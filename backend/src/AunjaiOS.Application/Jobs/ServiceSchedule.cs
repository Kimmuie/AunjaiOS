namespace AunjaiOS.Application.Jobs;

// Warranty and next-service dates, worked out from the rules in Settings.
// Nothing is stored: changing a rule updates every job. The countdown starts on the appointment date
// of a COMPLETED job.

/// Until = null while the job is not completed.
public record WarrantyDto(ServiceTierType ItemType, int Months, DateOnly? Until);

public class ServiceSchedule
{
    private readonly Dictionary<ServiceTierType, (int? Warranty, int? Schedule)> _rules;

    private ServiceSchedule(Dictionary<ServiceTierType, (int?, int?)> rules) => _rules = rules;

    public static async Task<ServiceSchedule> LoadAsync(IApplicationDbContext db, CancellationToken ct)
    {
        // A rule belongs to a whole column of the price table, so one tier per type is enough.
        var tiers = await db.ServiceTiers.AsNoTracking().ToListAsync(ct);

        return new ServiceSchedule(tiers
            .GroupBy(t => t.TierType)
            .ToDictionary(
                g => g.Key,
                g => g.OrderBy(t => t.CreatedAt).ThenBy(t => t.Id)
                      .Select(t => (t.WarrantyMonths, t.ServiceScheduleMonths)).First()));
    }

    private (int? Warranty, int? Schedule) RuleFor(ServiceTierType type) =>
        // "Buy with installation" has no column of its own: it follows the installation rule.
        _rules.GetValueOrDefault(type == ServiceTierType.BuyInstall ? ServiceTierType.Install : type);

    public IReadOnlyList<WarrantyDto> Warranties(IEnumerable<ServiceTierType> types, DateOnly? completedOn) =>
        types.Distinct()
            .Select(type => (type, months: RuleFor(type).Warranty))
            .Where(x => x.months is not null)
            .Select(x => new WarrantyDto(x.type, x.months!.Value, completedOn?.AddMonths(x.months.Value)))
            .ToList();

    /// The shortest interval among the job's services: the first one that falls due.
    public int? ScheduleMonths(IEnumerable<ServiceTierType> types) => types.Min(type => RuleFor(type).Schedule);

    /// One entry per customer and address: the NEWEST booked job that includes a repeat service.
    /// It replaces the due date of every older job. Due is null until that job is completed,
    /// so a new booking removes the old reminder. Drafts and repair-only visits replace nothing.
    public async Task<IReadOnlyList<Cycle>> CurrentCyclesAsync(
        IApplicationDbContext db, List<Guid> customerIds, CancellationToken ct)
    {
        var jobs = await db.Jobs.AsNoTracking()
            .Where(j => customerIds.Contains(j.CustomerId) && j.DraftStatus == DraftStatus.Finalized)
            .Select(j => new { j.Id, j.CustomerId, j.PlaceId, j.ScheduledDate, j.Status, Types = j.Items.Select(i => i.ItemType).ToList() })
            .ToListAsync(ct);

        return jobs
            .Select(j => (Job: j, Months: ScheduleMonths(j.Types)))
            .Where(x => x.Months is not null)
            .GroupBy(x => (x.Job.CustomerId, x.Job.PlaceId))
            .Select(g => g.OrderByDescending(x => x.Job.ScheduledDate).ThenByDescending(x => x.Job.Id).First())
            .Select(x => new Cycle(x.Job.Id, x.Job.CustomerId,
                x.Job.Status == JobStatus.Completed ? x.Job.ScheduledDate.AddMonths(x.Months!.Value) : null))
            .ToList();
    }
}

public record Cycle(Guid JobId, Guid CustomerId, DateOnly? Due);