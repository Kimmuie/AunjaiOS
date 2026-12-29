using System.Text.Json;
using AunjaiOS.Application.Jobs;

namespace AunjaiOS.Application.Commissions;

public interface ICommissionService
{
    Task<CommissionDayDto> GetDayAsync(DateOnly date, CancellationToken ct);
    Task EditJobAsync(DateOnly date, Guid jobId, EditCommissionRequest request, CancellationToken ct);
    Task EditExtraAsync(DateOnly date, Guid teamId, EditCommissionRequest request, CancellationToken ct);
    Task EditExpenseAsync(DateOnly date, EditExpenseRequest request, CancellationToken ct);
    Task ApproveTeamAsync(DateOnly date, Guid teamId, ApproveTeamRequest request, CancellationToken ct);
    Task ApproveExpensesAsync(DateOnly date, ApproveExpensesRequest request, CancellationToken ct);
}

// A day's commission comes from COMPLETED jobs whose appointment is on that date.
// Each job's commission is split equally between those at work when it was marked เสร็จสิ้น.
// The office can change a job's amount and technicians, and add an extra amount per team and day.
// Pending cards are worked out live from the current rules and those recorded crews.
// Approving freezes them into CommissionRun/CommissionLine and writes the ledger:
//   - one run per job, PeriodStart = PeriodEnd = the day
//   - one line per job and technician: CommissionValue = their share of that job (%), 0 = ลางาน
//   - an extra amount sits on the day's first run (CustomAmount), with one Fixed line per technician
public class CommissionService : ICommissionService
{
    private const string LedgerCategoryName = "ค่าพนักงาน";   // system category, see LedgerSettingsService
    private const string CommissionItemName = "ค่าคอมมิชชั่นช่าง";
    private const string MonthlyItemName = "ค่าใช้จ่ายรายเดือน";

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public CommissionService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<CommissionDayDto> GetDayAsync(DateOnly date, CancellationToken ct)
    {
        var teams = (await PendingTeamsAsync(date, ct)).Concat(await ApprovedTeamsAsync(date, ct))
            .OrderBy(t => t.TeamName).ThenBy(t => t.Approved)
            .ToList();
        return new CommissionDayDto(date, await ExpenseCardsAsync(date, ct), teams);
    }

    // ------------------------------------------------------------ edits

    public async Task EditJobAsync(DateOnly date, Guid jobId, EditCommissionRequest r, CancellationToken ct)
    {
        var job = await _db.Jobs.FirstOrDefaultAsync(j => j.Id == jobId && j.ScheduledDate == date
                      && j.TeamId != null && j.Status == JobStatus.Completed && j.DraftStatus == DraftStatus.Finalized, ct)
                  ?? throw new NotFoundException("Job not found on this day.");
        if (await _db.CommissionRuns.AnyAsync(x => x.JobId == jobId, ct))
            throw new ConflictException("This job is already paid.");
        var ids = await TechniciansAsync(r.UserIds, ct);

        // Those taken off stay in the record as not working, so their chip is crossed out.
        var before = (await CrewsAsync([job], ct))[job.Id];
        var crew = before.Select(m => new CrewMember(m.UserId, ids.Contains(m.UserId)))
            .Concat(ids.Where(id => before.All(m => m.UserId != id)).Select(id => new CrewMember(id, true)))
            .ToList();

        job.CompletionCrew = CompletionCrew.Write(crew);
        if (r.Amount is { } amount) job.CommissionOverride = CheckAmount(amount);
        await _db.SaveChangesAsync(ct);
    }

    public async Task EditExtraAsync(DateOnly date, Guid teamId, EditCommissionRequest r, CancellationToken ct)
    {
        var card = (await PendingTeamsAsync(date, ct)).FirstOrDefault(t => t.TeamId == teamId)
                   ?? throw new ConflictException("There is nothing left to approve for this team on this day.");
        var amount = CheckAmount(r.Amount ?? card.Extra.Amount);
        var ids = amount == 0 && r.UserIds.Count == 0 ? [] : await TechniciansAsync(r.UserIds, ct);

        var row = await _db.TeamExtras.FirstOrDefaultAsync(x => x.Date == date && x.TeamId == teamId, ct);
        if (row is null)
        {
            row = new TeamExtra { Date = date, TeamId = teamId };
            _db.TeamExtras.Add(row);
        }
        row.Amount = amount;
        row.UserIds = JsonSerializer.Serialize(ids);
        await _db.SaveChangesAsync(ct);
    }

    public async Task EditExpenseAsync(DateOnly date, EditExpenseRequest r, CancellationToken ct)
    {
        var card = (await ExpenseCardsAsync(date, ct)).FirstOrDefault(c => !c.Approved);
        if (card is null || !card.Rows.Any(x => x.UserId == r.UserId && x.Name == r.Name))
            throw new NotFoundException("This payment is not waiting on this day.");

        var row = await _db.MonthlyPayments.FirstOrDefaultAsync(
            p => p.DueDate == date && p.UserId == r.UserId && p.Name == r.Name, ct);
        if (row is null)
        {
            row = new MonthlyPayment { DueDate = date, UserId = r.UserId, Name = r.Name };
            _db.MonthlyPayments.Add(row);
        }
        row.Amount = CheckAmount(r.Amount);
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ approve

    public async Task ApproveTeamAsync(DateOnly date, Guid teamId, ApproveTeamRequest r, CancellationToken ct)
    {
        var card = (await PendingTeamsAsync(date, ct)).FirstOrDefault(t => t.TeamId == teamId)
                   ?? throw new ConflictException("There is nothing left to approve for this team on this day.");
        var extra = card.Extra.Amount;
        if (card.JobsTotal + extra != r.ExpectedTotal)
            throw new ConflictException("The amounts changed since you opened this page. Please check the new total.");

        var nobody = card.Jobs.FirstOrDefault(j => j.Commission > 0 && j.Crew.Count == 0);
        if (nobody is not null)
            throw new ConflictException($"Job {nobody.JobNumber} has no technician. Add one, then approve.");
        if (extra > 0 && card.Extra.Crew.Count == 0)
            throw new ConflictException("Choose who gets the extra commission.");

        var jobIds = card.Jobs.Select(j => j.JobId).ToList();
        var jobs = await _db.Jobs.AsNoTracking().Where(j => jobIds.Contains(j.Id)).ToListAsync(ct);
        var crews = await CrewsAsync(jobs, ct);

        var now = DateTime.UtcNow;
        var paid = card.Shares.ToDictionary(x => x.UserId, _ => 0m);
        var first = true;

        foreach (var job in card.Jobs)
        {
            var run = new CommissionRun
            {
                JobId = job.JobId,
                PeriodStart = date,
                PeriodEnd = date,
                Status = CommissionRunStatus.Approved,
                CustomAmount = first && extra > 0 ? extra : null,
                ApprovedByUserId = _currentUser.UserId,
                ApprovedAt = now
            };
            _db.CommissionRuns.Add(run);

            var crew = crews[job.JobId];
            var weights = crew.Select(m => m.Present ? 1m : 0m).ToArray();
            var parts = CommissionMath.Split(job.Commission, weights);
            for (var i = 0; i < parts.Length; i++)
            {
                var pct = crew[i].Present ? Math.Round(100m / weights.Sum(), 2) : 0m;
                _db.CommissionLines.Add(Line(run, teamId, crew[i].UserId, CommissionType.Percent, pct, job.Commission, parts[i]));
                paid[crew[i].UserId] += parts[i];
            }

            if (first && extra > 0)
            {
                var extraParts = SplitEqually(extra, card.Extra.Crew.Count);
                for (var i = 0; i < extraParts.Length; i++)
                {
                    var userId = card.Extra.Crew[i].UserId;
                    _db.CommissionLines.Add(Line(run, teamId, userId, CommissionType.Fixed, extraParts[i], extra, extraParts[i]));
                    paid[userId] += extraParts[i];
                }
            }
            first = false;
        }

        // The draft is used up: a job finished later on this day must not get the same extra again.
        _db.TeamExtras.RemoveRange(await _db.TeamExtras.Where(x => x.Date == date && x.TeamId == teamId).ToListAsync(ct));

        var (category, item) = await LedgerItemAsync(CommissionItemName, ct);
        foreach (var share in card.Shares.Where(x => paid[x.UserId] > 0))
            _db.LedgerEntries.Add(Entry(date, now, category, item, paid[share.UserId], $"{card.TeamName} · {share.Name}"));

        await _db.SaveChangesAsync(ct);   // one call = one transaction: all of it, or none of it
    }

    public async Task ApproveExpensesAsync(DateOnly date, ApproveExpensesRequest r, CancellationToken ct)
    {
        var card = (await ExpenseCardsAsync(date, ct)).FirstOrDefault(c => !c.Approved)
                   ?? throw new ConflictException("There is nothing left to approve on this day.");
        if (card.Total != r.ExpectedTotal)
            throw new ConflictException("The expenses changed since you opened this page. Please check the new total.");

        var now = DateTime.UtcNow;
        var (category, item) = await LedgerItemAsync(MonthlyItemName, ct);
        var drafts = await _db.MonthlyPayments.Where(p => p.DueDate == date && p.ApprovedAt == null).ToListAsync(ct);

        foreach (var row in card.Rows)
        {
            var payment = drafts.FirstOrDefault(p => p.UserId == row.UserId && p.Name == row.Name);
            if (payment is null)
            {
                payment = new MonthlyPayment { UserId = row.UserId, Name = row.Name, DueDate = date };
                _db.MonthlyPayments.Add(payment);
            }
            payment.Amount = row.Amount;
            payment.ApprovedByUserId = _currentUser.UserId;
            payment.ApprovedAt = now;
            if (row.Amount > 0)
                _db.LedgerEntries.Add(Entry(date, now, category, item, row.Amount, $"{row.UserName} · {row.Name}"));
        }

        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ monthly expenses

    /// At most two cards: what is still to pay, and what was already paid.
    private async Task<List<ExpenseCardDto>> ExpenseCardsAsync(DateOnly date, CancellationToken ct)
    {
        var lastDay = date.Day == DateTime.DaysInMonth(date.Year, date.Month);
        var due = await _db.MonthlyExpenses.AsNoTracking()
            .Where(e => e.PayDay == date.Day || (lastDay && e.PayDay == 0))
            .ToListAsync(ct);
        var saved = await _db.MonthlyPayments.AsNoTracking().Where(p => p.DueDate == date).ToListAsync(ct);
        var paid = saved.Where(p => p.ApprovedAt != null).ToList();

        var names = await NamesAsync(due.Select(e => e.UserId).Concat(paid.Select(p => p.UserId)), ct);

        var open = due
            .Where(e => !paid.Any(p => p.UserId == e.UserId && p.Name == e.Name))
            // Two rows with the same name for one person are paid as one.
            .GroupBy(e => (e.UserId, e.Name))
            .Select(g => new ExpenseRowDto(g.Key.UserId, names.GetValueOrDefault(g.Key.UserId, "—"), g.Key.Name,
                // an amount edited for this date wins over the monthly setting
                saved.FirstOrDefault(p => p.UserId == g.Key.UserId && p.Name == g.Key.Name)?.Amount ?? g.Sum(e => e.Amount)))
            .ToList();
        var done = paid
            .Select(p => new ExpenseRowDto(p.UserId, names.GetValueOrDefault(p.UserId, "—"), p.Name, p.Amount))
            .ToList();

        return new[] { (Approved: false, Rows: open), (Approved: true, Rows: done) }
            .Where(c => c.Rows.Count > 0)
            .Select(c => new ExpenseCardDto(c.Approved, c.Rows.Sum(x => x.Amount),
                c.Rows.OrderBy(x => x.UserName).ThenBy(x => x.Name).ToList()))
            .ToList();
    }

    // ------------------------------------------------------------ team cards

    private async Task<List<TeamCardDto>> PendingTeamsAsync(DateOnly date, CancellationToken ct)
    {
        var jobs = await _db.Jobs.AsNoTracking()
            .Where(j => j.ScheduledDate == date && j.TeamId != null
                        && j.Status == JobStatus.Completed && j.DraftStatus == DraftStatus.Finalized)
            .ToListAsync(ct);
        var jobIds = jobs.Select(j => j.Id).ToList();
        var done = await _db.CommissionRuns.AsNoTracking()
            .Where(r => jobIds.Contains(r.JobId)).Select(r => r.JobId).ToListAsync(ct);
        jobs = jobs.Where(j => !done.Contains(j.Id)).ToList();
        if (jobs.Count == 0) return [];

        var teamIds = jobs.Select(j => j.TeamId!.Value).Distinct().ToList();
        var teams = await _db.Teams.AsNoTracking().Where(t => teamIds.Contains(t.Id)).ToListAsync(ct);
        var crews = await CrewsAsync(jobs, ct);
        var drafts = await _db.TeamExtras.AsNoTracking()
            .Where(x => x.Date == date && teamIds.Contains(x.TeamId)).ToListAsync(ct);
        var draftIds = drafts.ToDictionary(x => x.TeamId, x => JsonSerializer.Deserialize<List<Guid>>(x.UserIds)!);
        var names = await NamesAsync(crews.Values.SelectMany(c => c).Select(m => m.UserId)
            .Concat(draftIds.Values.SelectMany(x => x)), ct);
        var details = await JobDetailsAsync(jobs, ct);
        var items = await _db.JobItems.AsNoTracking().Where(i => jobIds.Contains(i.JobId)).ToListAsync(ct);
        var rules = await RulesAsync(ct);

        return teams.Select(team =>
        {
            var teamJobs = jobs.Where(j => j.TeamId == team.Id)
                .OrderBy(j => j.TimeSlot).ThenBy(j => j.JobNumber)
                .Select(j =>
                {
                    var own = items.Where(i => i.JobId == j.Id).OrderBy(i => i.CreatedAt).ThenBy(i => i.Id).ToList();
                    var commission = j.CommissionOverride ?? own.Sum(i => rules.TryGetValue(RuleType(i.ItemType), out var rule)
                        ? CommissionMath.ForItem(rule.Type, rule.Value, i.LineTotal, i.Qty)
                        : 0m);
                    return details(j, own, commission,
                        Crew(crews[j.Id].Where(m => m.Present).Select(m => m.UserId), names));
                })
                .ToList();
            var total = teamJobs.Sum(j => j.Commission);

            var earned = new Dictionary<Guid, (decimal Amount, bool Worked)>();
            foreach (var job in teamJobs)
            {
                var crew = crews[job.JobId];
                var parts = CommissionMath.Split(job.Commission, crew.Select(m => m.Present ? 1m : 0m).ToArray());
                for (var i = 0; i < parts.Length; i++)
                {
                    var (amount, worked) = earned.GetValueOrDefault(crew[i].UserId);
                    earned[crew[i].UserId] = (amount + parts[i], worked || crew[i].Present);
                }
            }


            // With nothing saved, the extra row is 0 and lists everyone who worked that day.
            var draft = drafts.FirstOrDefault(x => x.TeamId == team.Id);
            var extra = draft?.Amount ?? 0m;
            var extraIds = draft is null
                ? earned.Where(e => e.Value.Worked).Select(e => e.Key).ToList()
                : draftIds[team.Id];
            var extraParts = SplitEqually(extra, extraIds.Count);
            for (var i = 0; i < extraParts.Length; i++)
            {
                var (amount, _) = earned.GetValueOrDefault(extraIds[i]);
                earned[extraIds[i]] = (amount + extraParts[i], true);
            }

            var shares = Shares(earned.Select(e => (e.Key, e.Value.Amount, e.Value.Worked)).ToList(), names);
            return new TeamCardDto(team.Id, team.TeamName, false, total, new ExtraDto(extra, Crew(extraIds, names)),
                shares, teamJobs);
        }).ToList();
    }

    private async Task<List<TeamCardDto>> ApprovedTeamsAsync(DateOnly date, CancellationToken ct)
    {
        var runs = await _db.CommissionRuns.AsNoTracking()
            .Where(r => r.PeriodStart == date && r.Status == CommissionRunStatus.Approved)
            .ToListAsync(ct);
        if (runs.Count == 0) return [];

        var runIds = runs.Select(r => r.Id).ToList();
        var lines = await _db.CommissionLines.AsNoTracking().Where(l => runIds.Contains(l.CommissionRunId)).ToListAsync(ct);
        var jobIds = runs.Select(r => r.JobId).ToList();
        var jobs = await _db.Jobs.AsNoTracking().Where(j => jobIds.Contains(j.Id)).ToListAsync(ct);
        var items = await _db.JobItems.AsNoTracking().Where(i => jobIds.Contains(i.JobId)).ToListAsync(ct);
        var teamIds = lines.Select(l => l.TeamId).Distinct().ToList();
        var teams = await _db.Teams.AsNoTracking().Where(t => teamIds.Contains(t.Id)).ToListAsync(ct);
        var names = await NamesAsync(lines.Select(l => l.UserId), ct);
        var details = await JobDetailsAsync(jobs, ct);

        return teamIds.Select(teamId =>
        {
            var teamLines = lines.Where(l => l.TeamId == teamId).ToList();
            var teamRunIds = teamLines.Select(l => l.CommissionRunId).Distinct().ToList();
            var teamRuns = runs.Where(r => teamRunIds.Contains(r.Id)).ToList();

            var teamJobs = jobs.Where(j => teamRuns.Any(r => r.JobId == j.Id))
                .OrderBy(j => j.TimeSlot).ThenBy(j => j.JobNumber)
                .Select(j => details(j,
                    items.Where(i => i.JobId == j.Id).OrderBy(i => i.CreatedAt).ThenBy(i => i.Id).ToList(),
                    // the frozen commission of this job = its share lines added up
                    teamLines.Where(l => l.CommissionType == CommissionType.Percent
                                         && teamRuns.Any(r => r.Id == l.CommissionRunId && r.JobId == j.Id))
                             .Sum(l => l.CommissionAmount),
                    teamLines.Where(l => l.CommissionType == CommissionType.Percent && l.CommissionValue > 0
                                         && teamRuns.Any(r => r.Id == l.CommissionRunId && r.JobId == j.Id))
                             .Select(l => new CrewDto(l.UserId, names.GetValueOrDefault(l.UserId, "—"))).ToList()))
                .ToList();

            var shares = Shares(teamLines.GroupBy(l => l.UserId)
                .Select(g => (g.Key,
                    g.Sum(l => l.CommissionAmount),
                    g.Any(l => l.CommissionType == CommissionType.Fixed || l.CommissionValue > 0)))
                .ToList(), names);
            var extraIds = teamLines.Where(l => l.CommissionType == CommissionType.Fixed).Select(l => l.UserId);

            return new TeamCardDto(teamId, teams.FirstOrDefault(t => t.Id == teamId)?.TeamName ?? "—", true,
                teamJobs.Sum(j => j.Commission),
                new ExtraDto(teamRuns.Sum(r => r.CustomAmount ?? 0m), Crew(extraIds, names)), shares, teamJobs);
        }).ToList();
    }

    // ------------------------------------------------------------ helpers

    /// The crew of each job. A job finished before crews were recorded counts the whole team as at work.
    private async Task<Dictionary<Guid, List<CrewMember>>> CrewsAsync(List<Job> jobs, CancellationToken ct)
    {
        var teamIds = jobs.Select(j => j.TeamId!.Value).Distinct().ToList();
        var members = await _db.TeamMembers.AsNoTracking().Where(m => teamIds.Contains(m.TeamId)).ToListAsync(ct);
        return jobs.ToDictionary(j => j.Id, j => CompletionCrew.Read(j.CompletionCrew)
            ?? members.Where(m => m.TeamId == j.TeamId).Select(m => new CrewMember(m.UserId, true)).ToList());
    }

    /// The chips of a card, largest first.
    private static List<ShareDto> Shares(List<(Guid UserId, decimal Amount, bool Worked)> people,
        Dictionary<Guid, string> names)
    {
        var ordered = people.OrderByDescending(p => p.Worked).ThenBy(p => names.GetValueOrDefault(p.UserId, "")).ToList();
        var pcts = CommissionMath.DayShares(ordered.Select(p => (p.Amount, p.Worked)).ToList());
        return ordered.Select((p, i) => new ShareDto(p.UserId, names.GetValueOrDefault(p.UserId, "—"), pcts[i], p.Amount)).ToList();
    }

    private static List<CrewDto> Crew(IEnumerable<Guid> ids, Dictionary<Guid, string> names) =>
        ids.Select(id => new CrewDto(id, names.GetValueOrDefault(id, "—"))).ToList();

    private static decimal[] SplitEqually(decimal amount, int people) =>
        CommissionMath.Split(amount, Enumerable.Repeat(1m, people).ToArray());

    private static decimal CheckAmount(decimal amount)
    {
        Check.InRange(amount, 0m, 1_000_000m, "Amount");
        if (decimal.Round(amount, 2) != amount) throw new BadRequestException("Amount can have 2 decimals at most.");
        return amount;
    }

    /// At least one technician, each a real one.
    private async Task<List<Guid>> TechniciansAsync(List<Guid>? userIds, CancellationToken ct)
    {
        var ids = (userIds ?? []).Distinct().ToList();
        if (ids.Count is 0 or > 20) throw new BadRequestException("Choose at least one technician.");
        var found = await _db.Users.AsNoTracking()
            .Where(u => ids.Contains(u.Id) && u.Role == UserRole.Technician).Select(u => u.Id).ToListAsync(ct);
        if (found.Count != ids.Count) throw new BadRequestException("Only technicians can receive commission.");
        return ids;
    }

    /// Customer and address names for a set of jobs, returned as a function that builds the row.
    private async Task<Func<Job, List<JobItem>, decimal, List<CrewDto>, CommissionJobDto>> JobDetailsAsync(List<Job> jobs, CancellationToken ct)
    {
        var customerIds = jobs.Select(j => j.CustomerId).Distinct().ToList();
        var placeIds = jobs.Where(j => j.PlaceId != null).Select(j => j.PlaceId!.Value).Distinct().ToList();
        var customers = await _db.Customers.AsNoTracking().Where(c => customerIds.Contains(c.Id))
            .ToDictionaryAsync(c => c.Id, c => c.Name, ct);
        var places = await _db.CustomerPlaces.AsNoTracking().Where(p => placeIds.Contains(p.Id))
            .ToDictionaryAsync(p => p.Id, p => p.PlaceName, ct);

        return (job, items, commission, crew) => new CommissionJobDto(
            job.Id, job.JobNumber, customers.GetValueOrDefault(job.CustomerId, "—"),
            job.PlaceId is { } place ? places.GetValueOrDefault(place) : null,
            items.Select(i => new CommissionItemDto(i.ItemType, i.AcType, i.Btu, i.Qty)).ToList(),
            commission, crew);
    }

    private async Task<Dictionary<Guid, string>> NamesAsync(IEnumerable<Guid> userIds, CancellationToken ct)
    {
        var ids = userIds.Distinct().ToList();
        return await _db.Users.AsNoTracking().Where(u => ids.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.Nickname ?? u.FullName, ct);
    }

    /// The commission rule of each column of the price table (Settings).
    private async Task<Dictionary<ServiceTierType, (CommissionType Type, decimal Value)>> RulesAsync(CancellationToken ct)
    {
        var tiers = await _db.ServiceTiers.AsNoTracking().ToListAsync(ct);
        return tiers.GroupBy(t => t.TierType).ToDictionary(
            g => g.Key,
            g => g.OrderBy(t => t.CreatedAt).ThenBy(t => t.Id).Select(t => (t.CommissionType, t.CommissionValue)).First());
    }

    // "Buy with installation" has no column of its own: it follows the installation rule.
    private static ServiceTierType RuleType(ServiceTierType type) =>
        type == ServiceTierType.BuyInstall ? ServiceTierType.Install : type;

    /// Finds the ledger category and item for these payments, creating them the first time.
    private async Task<(LedgerCategory, LedgerItem)> LedgerItemAsync(string itemName, CancellationToken ct)
    {
        var category = await _db.LedgerCategories.FirstOrDefaultAsync(c => c.Name == LedgerCategoryName, ct);
        if (category is null)
        {
            category = new LedgerCategory { Name = LedgerCategoryName, Color = "Red" };
            _db.LedgerCategories.Add(category);
        }

        var item = await _db.LedgerItems.FirstOrDefaultAsync(i => i.CategoryId == category.Id && i.Name == itemName, ct);
        if (item is null)
        {
            item = new LedgerItem { Name = itemName, CategoryId = category.Id };
            _db.LedgerItems.Add(item);
        }
        return (category, item);
    }

    private static CommissionLine Line(CommissionRun run, Guid teamId, Guid userId,
        CommissionType type, decimal value, decimal baseAmount, decimal amount) => new()
    {
        CommissionRunId = run.Id, TeamId = teamId, UserId = userId,
        CommissionType = type, CommissionValue = value, BaseAmount = baseAmount, CommissionAmount = amount
    };

    private static LedgerEntry Entry(DateOnly date, DateTime now, LedgerCategory category, LedgerItem item,
        decimal amount, string note) => new()
    {
        EntryDate = date, OccurredAt = now, LedgerCategoryId = category.Id, LedgerItemId = item.Id,
        Amount = amount, Note = note
    };
}