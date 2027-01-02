using AunjaiOS.Application.Promotions;
using AunjaiOS.Domain.Common;

namespace AunjaiOS.Application.Jobs;

public class JobService : IJobService
{
    private const int MaxRows = 50;

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public JobService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    private bool IsOffice => _currentUser.Role is UserRole.Admin or UserRole.Owner;
    private Guid UserId => _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");

    // ------------------------------------------------------------ queries

    /// A few numbers instead of the whole list, so screens can ask often whether anything changed.
    public async Task<string> VersionAsync(CancellationToken ct)
    {
        var jobs = Visible().AsNoTracking();
        var items = jobs.SelectMany(j => j.Items);
        var costs = jobs.SelectMany(j => j.CostAdjustments);

        return string.Join('|',
            await jobs.CountAsync(ct), await jobs.MaxAsync(j => (DateTime?)(j.UpdatedAt ?? j.CreatedAt), ct),
            await items.CountAsync(ct), await items.MaxAsync(i => (DateTime?)(i.UpdatedAt ?? i.CreatedAt), ct),
            await costs.CountAsync(ct), await costs.MaxAsync(a => (DateTime?)(a.UpdatedAt ?? a.CreatedAt), ct));
    }

    public async Task<PagedResult<JobListDto>> ListAsync(JobQuery q, CancellationToken ct)
    {
        var query = Visible().AsNoTracking();

        if (q.Date is { } date) query = query.Where(j => j.ScheduledDate == date);
        if (q.Status is { } status) query = query.Where(j => j.Status == status);

        var page = await query
            .OrderBy(j => j.ScheduledDate).ThenBy(j => j.TimeSlot).ThenBy(j => j.Id)
            .Select(j => new JobListDto(
                j.Id, j.JobNumber, j.Customer.Name,
                j.Place != null ? j.Place.PlaceName : null,
                j.Place != null ? j.Place.GoogleMapsUrl : null,
                j.ScheduledDate, j.TimeSlot, j.Status, j.DraftStatus, j.TotalAmount,
                j.Items.OrderBy(i => i.CreatedAt).ThenBy(i => i.Id)
                    .Select(i => new JobSummaryItemDto(i.ItemType, i.AcType, i.Btu, i.Qty))
                    .ToList(),
                j.Customer.ContactPhone,
                j.Team != null ? j.Team.TeamName : null,
                j.CostAdjustments.OrderBy(a => a.CreatedAt).ThenBy(a => a.Id)
                    .Select(a => new JobSummaryAdjustmentDto(a.AdjType, a.Description, a.Qty, a.Amount))
                    .ToList(),
                j.Customer.LineId,
                j.Customer.Facebook,
                j.Customer.Code))
            .ToPagedAsync(q.Page, q.PageSize, ct);

        var changes = await ChangesAsync(page.Items.Select(j => j.Id).ToList(), ct);
        var schedule = await ServiceSchedule.LoadAsync(_db, ct);

        var pageIds = page.Items.Select(j => j.Id).ToList();
        var customerIds = await _db.Jobs.AsNoTracking().Where(j => pageIds.Contains(j.Id))
            .Select(j => j.CustomerId).Distinct().ToListAsync(ct);
        var due = (await schedule.CurrentCyclesAsync(_db, customerIds, ct)).ToDictionary(c => c.JobId, c => c.Due);

        return page with { Items = page.Items.Select(j => WithSchedule(j, schedule, due.GetValueOrDefault(j.Id)) with { Changes = changes[j.Id].ToList() }).ToList() };
    }

    private static JobListDto WithSchedule(JobListDto job, ServiceSchedule schedule, DateOnly? nextService)
    {
        DateOnly? completedOn = job.Status == JobStatus.Completed && job.DraftStatus == DraftStatus.Finalized
            ? job.ScheduledDate : null;
        return job with
        {
            Warranties = schedule.Warranties(job.Items.Select(i => i.ItemType), completedOn),
            NextServiceDate = nextService
        };
    }

    public async Task<JobDetailDto> GetAsync(Guid id, CancellationToken ct)
    {
        var job = await Visible().AsNoTracking()
                      .Include(j => j.Customer)
                      .Include(j => j.Place)
                      .Include(j => j.Team)
                      .Include(j => j.Items)
                      .Include(j => j.CostAdjustments)
                      .FirstOrDefaultAsync(j => j.Id == id, ct)
                  ?? throw new NotFoundException("Job not found.");

        var canAct = IsOffice || await IsLeadAsync(job.TeamId, ct);

        var deposit = job.CostAdjustments.Where(a => a.AdjType == AdjustmentType.Deposit).Sum(a => a.Amount);

        var changes = await ChangesAsync([job.Id], ct);

        return new JobDetailDto(
            job.Id, job.JobNumber, job.CustomerId, job.Customer.Name, job.Customer.ContactPhone,
            job.PlaceId, job.Place?.PlaceName, job.Place?.GoogleMapsUrl, job.Place?.Lat, job.Place?.Lng,
            job.TeamId, job.Team?.TeamName,
            job.ScheduledDate, job.TimeSlot, job.Status, job.DraftStatus,
            job.TotalAmount, deposit, job.TotalAmount - deposit,
            CanChangeStatus: canAct && (IsOffice || job.Status != JobStatus.Completed),
            CanEditWork: canAct && (IsOffice || job.Status == JobStatus.InProgress),
            job.Items.OrderBy(i => i.CreatedAt).ThenBy(i => i.Id)
                .Select(i => new JobItemDto(i.Id, i.ItemType, i.AcType, i.Btu, i.Qty, i.Brand, i.Model,
                                            i.Note, i.UnitPrice, i.LineTotal, i.UnitPrice == 0))
                .ToList(),
            job.CostAdjustments.OrderBy(a => a.CreatedAt).ThenBy(a => a.Id)
                .Select(a => new JobAdjustmentDto(a.Id, a.AdjType, a.Description, a.UnitPrice, a.Qty,
                                                  a.Amount, a.Note))
                .ToList())
        {
            Changes = changes[job.Id].ToList(),
            Promotions = await PromotionsOfAsync(job.Id, ct)
        };
    }

    /// Prices only, for the edit screen. Commission settings stay with the office.
    public async Task<IReadOnlyList<PriceServiceDto>> PriceListAsync(CancellationToken ct) =>
        (await _db.Services.AsNoTracking().Where(s => s.IsActive).Include(s => s.Tiers).ToListAsync(ct))
            .Select(s => new PriceServiceDto(s.AcType, s.BtuMin, s.BtuMax, s.IsActive,
                s.Tiers.Where(t => !t.IsDeleted).Select(t => new PriceTierDto(t.TierType, t.Price)).ToList()))
            .ToList();

    public async Task<NextJobNumberDto> PreviewNumberAsync(DateOnly date, CancellationToken ct)
    {
        EnsureOffice();
        return new NextJobNumberDto(await NextJobNumberAsync(date, ct));
    }

    // ------------------------------------------------------------ admin: booking

    public async Task<JobDetailDto> CreateAsync(JobRequest r, CancellationToken ct)
    {
        EnsureOffice();
        var job = new Job();
        await FillBookingAsync(job, r, ct);
        _db.Jobs.Add(job);
        await SaveWithJobNumberAsync(ct);
        return await GetAsync(job.Id, ct);
    }

    public async Task<JobDetailDto> UpdateAsync(Guid id, JobRequest r, CancellationToken ct)
    {
        EnsureOffice();
        var job = await _db.Jobs
                      .Include(j => j.Items)
                      .Include(j => j.CostAdjustments)
                      .FirstOrDefaultAsync(j => j.Id == id, ct)
                  ?? throw new NotFoundException("Job not found.");

        if (job.DraftStatus == DraftStatus.Finalized && !r.Finalize)
            throw new ConflictException("A finalized job cannot go back to draft.");

        var oldTeamId = job.TeamId;
        await FillBookingAsync(job, r, ct);
        if (job.Status == JobStatus.Completed && job.TeamId != oldTeamId)
            job.CompletionCrew = await CompletionCrew.CaptureAsync(_db, job.TeamId, ct);
        await RecalculateTotalAsync(job, job.Items, job.CostAdjustments, ct);
        await SaveWithJobNumberAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeactivateAsync(Guid id, CancellationToken ct)
    {
        EnsureOffice();
        var job = await _db.Jobs
                      .Include(j => j.Items)
                      .Include(j => j.CostAdjustments)
                      .FirstOrDefaultAsync(j => j.Id == id, ct)
                  ?? throw new NotFoundException("Job not found.");

        _db.Jobs.Remove(job);   // becomes a soft delete; the loaded rows go with it
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ lead + admin: work

    public async Task<JobDetailDto> SaveWorkAsync(Guid id, JobWorkRequest r, CancellationToken ct)
    {
        var job = await LoadForActionAsync(id, ct);

        if (!IsOffice && job.Status != JobStatus.InProgress)
            throw new ConflictException("แก้ไขงานได้เมื่อสถานะกำลังดำเนินการเท่านั้น");

        // Both lists are required: a forgotten field must not silently delete every row.
        var items = r.Items ?? throw new BadRequestException("Items is required (send [] for none).");
        var extras = r.ExtraCharges ?? throw new BadRequestException("ExtraCharges is required (send [] for none).");
        if (items.Count > MaxRows || extras.Count > MaxRows)
            throw new BadRequestException($"At most {MaxRows} rows per list.");

        // The office saving the job means it has been checked, so old marks are cleared.
        if (IsOffice) await ClearLeadChangesAsync(job.Id, ct);

        var keptItems = await ApplyItemsAsync(job, items, ct);
        var keptCosts = ApplyExtraCharges(job, extras);
        await RecalculateTotalAsync(job, keptItems, keptCosts, ct);
        job.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);   // one call = one transaction: all rows are saved, or none
        return await GetAsync(id, ct);
    }

    public async Task<JobDetailDto> SetStatusAsync(Guid id, JobStatus status, CancellationToken ct)
    {
        if (!Enum.IsDefined(status)) throw new BadRequestException("Status is not valid.");
        var job = await LoadForActionAsync(id, ct);

        if (job.Status == status) return await GetAsync(id, ct);   // double tap: nothing to do
        if (job.DraftStatus == DraftStatus.Draft)
            throw new ConflictException("Finalize the job before changing its status.");

        // Technicians follow the normal flow. Admin/owner may correct mistakes freely.
        var allowed = IsOffice || (job.Status, status) is
            (JobStatus.Pending, JobStatus.InProgress) or
            (JobStatus.Pending, JobStatus.Problem) or
            (JobStatus.InProgress, JobStatus.Completed) or
            (JobStatus.InProgress, JobStatus.Problem) or
            (JobStatus.Problem, JobStatus.InProgress);
        if (!allowed) throw new ConflictException($"Cannot change status from {job.Status} to {status}.");
        if (!IsOffice && job.ScheduledDate != ThaiTime.Today)
            throw new ConflictException("เปลี่ยนสถานะงานได้ในวันนัดหมายเท่านั้น");

        if (status == JobStatus.Completed && job.Items.Any(i => i.UnitPrice == 0))
            throw new ConflictException("Some items have no price yet. Ask an admin to set it first.");

        job.Status = status;
        job.CommissionOverride = null;
        job.CompletionCrew = status == JobStatus.Completed
            ? await CompletionCrew.CaptureAsync(_db, job.TeamId, ct)
            : null;
        // Stamps earned since the booking may unlock a reward now.
        await RecalculateTotalAsync(job, job.Items, job.CostAdjustments, ct);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    // ------------------------------------------------------------ permissions

    /// Every read starts here, so a technician can never see another team's job.
    private IQueryable<Job> Visible()
    {
        if (IsOffice) return _db.Jobs;

        var userId = UserId;
        return _db.Jobs.Where(j =>
            j.DraftStatus == DraftStatus.Finalized &&
            _db.TeamMembers.Any(m => m.TeamId == j.TeamId && m.UserId == userId));
    }

    private Task<bool> IsLeadAsync(Guid? teamId, CancellationToken ct)
    {
        var userId = UserId;
        return _db.TeamMembers.AnyAsync(
            m => m.TeamId == teamId && m.UserId == userId && m.MemberRole == MemberRole.Lead, ct);
    }

    private async Task<Job> LoadForActionAsync(Guid id, CancellationToken ct)
    {
        var job = await Visible()
                      .Include(j => j.Items)
                      .Include(j => j.CostAdjustments)
                      .FirstOrDefaultAsync(j => j.Id == id, ct)
                  ?? throw new NotFoundException("Job not found.");

        if (!IsOffice && !await IsLeadAsync(job.TeamId, ct))
            throw new ForbiddenException("Only the team leader can change this job.");

        return job;
    }

    private void EnsureOffice()
    {
        if (!IsOffice) throw new ForbiddenException("Only an admin or owner can do this.");
    }

    // ------------------------------------------------------------ leader changes

    /// Removed rows are soft-deleted, so the filter is ignored to find them too.
    private async Task<ILookup<Guid, JobChangeDto>> ChangesAsync(List<Guid> jobIds, CancellationToken ct)
    {
        var items = await _db.JobItems.IgnoreQueryFilters().AsNoTracking()
            .Where(i => jobIds.Contains(i.JobId) && i.LeadChange != null)
            .ToListAsync(ct);
        var costs = await _db.JobCostAdjustments.IgnoreQueryFilters().AsNoTracking()
            .Where(a => jobIds.Contains(a.JobId) && a.LeadChange != null)
            .ToListAsync(ct);

        return items.OrderBy(i => i.CreatedAt).Select(i => (i.JobId, Change: LeadChanges.ToDto(i)))
            .Concat(costs.OrderBy(a => a.CreatedAt).Select(a => (a.JobId, Change: LeadChanges.ToDto(a))))
            .ToLookup(x => x.JobId, x => x.Change);
    }

    private async Task ClearLeadChangesAsync(Guid jobId, CancellationToken ct)
    {
        var items = await _db.JobItems.IgnoreQueryFilters()
            .Where(i => i.JobId == jobId && i.LeadChange != null).ToListAsync(ct);
        foreach (var item in items) item.LeadChange = null;

        var costs = await _db.JobCostAdjustments.IgnoreQueryFilters()
            .Where(a => a.JobId == jobId && a.LeadChange != null).ToListAsync(ct);
        foreach (var cost in costs) cost.LeadChange = null;
    }

    // ------------------------------------------------------------ work helpers

    private async Task<List<JobItem>> ApplyItemsAsync(Job job, List<JobItemInput> inputs, CancellationToken ct)
    {
        var existing = job.Items.ToDictionary(i => i.Id);
        EnsureKnownIds(inputs.Select(i => i.Id), existing.Keys);

        var services = await _db.Services.AsNoTracking()
            .Where(s => s.IsActive)
            .Include(s => s.Tiers)
            .ToListAsync(ct);

        var kept = new List<JobItem>();

        foreach (var input in inputs)
        {
            if (!Enum.IsDefined(input.ItemType)) throw new BadRequestException("Item type is not valid.");
            // Only a buy-back has no AC type.
            if (input.AcType is null ? input.ItemType != ServiceTierType.BuyBack : !Enum.IsDefined(input.AcType.Value))
                throw new BadRequestException("AC type is not valid.");
            if (input.Qty is < 1 or > 100) throw new BadRequestException("Quantity must be between 1 and 100.");
            if (input.Btu is < 1 or > 200_000) throw new BadRequestException("BTU is not valid.");
            var isNew = input.Id is null;
            var item = isNew ? new JobItem { JobId = job.Id } : existing[input.Id!.Value];
            var before = isNew ? null : ItemSnapshot.Of(item);

            var service = services.FirstOrDefault(s =>
                s.AcType == input.AcType &&
                (s.BtuMin == null || input.Btu >= s.BtuMin) &&
                (s.BtuMax == null || input.Btu <= s.BtuMax));
            var tier = service?.Tiers.FirstOrDefault(t => t.TierType == input.ItemType && !t.IsDeleted);
            // These types have no catalog price: it is typed per job.
            var ownPrice = input.ItemType is ServiceTierType.Repair or ServiceTierType.BuyInstall or ServiceTierType.BuyBack;

            // Re-price only when something that decides the price changed.
            // Otherwise keep the old snapshot, even if the catalog price has changed since.
            if (isNew || item.ItemType != input.ItemType || item.AcType != input.AcType || item.Btu != input.Btu)
            {
                // The office screen warns about a wrong size itself; check it here for a team leader.
                if (!IsOffice && !ownPrice && service is null)
                    throw new BadRequestException("ไม่มีขนาด BTU นี้ในการตั้งค่า กรุณาตรวจสอบรายการงานบริการ");

                item.ServiceId = service?.Id;
                item.ServiceTierId = tier?.Id;
                item.UnitPrice = tier?.Price ?? 0;   // 0 = "needs price" (custom price or not in the catalog)
            }

            // A team leader may type a price only where the price list has none.
            if (!IsOffice && input.UnitPrice is not null && input.UnitPrice != item.UnitPrice && !ownPrice && tier?.Price is > 0)
                throw new ForbiddenException("Only an admin or owner can change a catalog price.");
            if (input.UnitPrice is { } price)
                item.UnitPrice = Check.InRange(price, 0, 1_000_000, "Unit price");

            item.ItemType = input.ItemType;
            item.AcType = input.AcType;
            item.Btu = input.Btu;
            item.Qty = input.Qty;
            item.Brand = Check.Optional(input.Brand, 100, "Brand");
            item.Model = Check.Optional(input.Model, 100, "Model");
            item.Note = Check.Optional(input.Note, 500, "Note");
            item.LineTotal = item.UnitPrice * item.Qty;
            if (!IsOffice) item.LeadChange = LeadChanges.AfterSave(item.LeadChange, before, ItemSnapshot.Of(item));

            if (isNew) _db.JobItems.Add(item);
            kept.Add(item);
        }

        var removed = existing.Values.Except(kept).ToList();
        if (!IsOffice)
            foreach (var item in removed) item.LeadChange = LeadChanges.AfterRemove(item.LeadChange, ItemSnapshot.Of(item));
        _db.JobItems.RemoveRange(removed);   // soft delete

        return kept;
    }

    private List<JobCostAdjustment> ApplyExtraCharges(Job job, List<ExtraChargeInput> inputs)
    {
        // A technician only works with extra charges; deposits and discounts belong to the office.
        var existing = job.CostAdjustments
            .Where(a => IsOffice || a.AdjType == AdjustmentType.ExtraCharge)
            .ToDictionary(a => a.Id);
        var untouched = job.CostAdjustments.Where(a => !existing.ContainsKey(a.Id)).ToList();
        EnsureKnownIds(inputs.Select(i => i.Id), existing.Keys);

        var kept = new List<JobCostAdjustment>();

        foreach (var input in inputs)
        {
            if (!Enum.IsDefined(input.Type)) throw new BadRequestException("Cost type is not valid.");
            if (input.Qty is < 1 or > 1000) throw new BadRequestException("Quantity must be between 1 and 1000.");

            if (input.Type != AdjustmentType.ExtraCharge && !IsOffice)
                throw new ForbiddenException("Only an admin or owner can add a discount or deposit.");

            var isNew = input.Id is null;
            var row = isNew ? new JobCostAdjustment { JobId = job.Id } : existing[input.Id!.Value];
            var before = isNew ? null : CostSnapshot.Of(row);

            row.AdjType = input.Type;
            row.Description = Check.Required(input.Description, 200, "Description");
            row.UnitPrice = Check.InRange(input.UnitPrice, 0, 1_000_000, "Unit price");
            row.Qty = input.Qty;
            row.Amount = row.UnitPrice * row.Qty;
            row.Note = Check.Optional(input.Note, 500, "Note");
            if (!IsOffice) row.LeadChange = LeadChanges.AfterSave(row.LeadChange, before, CostSnapshot.Of(row));

            if (isNew) _db.JobCostAdjustments.Add(row);
            kept.Add(row);
        }

        var removed = existing.Values.Except(kept).ToList();
        if (!IsOffice)
            foreach (var row in removed) row.LeadChange = LeadChanges.AfterRemove(row.LeadChange, CostSnapshot.Of(row));
        _db.JobCostAdjustments.RemoveRange(removed);

        return kept.Concat(untouched).ToList();
    }

    private const decimal VatRate = 0.07m;   // m = decimal, the right type for money

    /// The one place the total is calculated. A deposit is a part payment, so it is not subtracted here.
    private async Task RecalculateTotalAsync(
        Job job, IEnumerable<JobItem> items, IEnumerable<JobCostAdjustment> costs, CancellationToken ct)
    {
        // A buy-back is money the shop pays the customer, so it is subtracted.
        var total = items.Sum(i => i.ItemType == ServiceTierType.BuyBack ? -i.LineTotal : i.LineTotal)
            + costs.Where(a => a.AdjType == AdjustmentType.ExtraCharge).Sum(a => a.Amount)
            - costs.Where(a => a.AdjType == AdjustmentType.Discount).Sum(a => a.Amount);
        var sold = total + items.Where(i => i.ItemType == ServiceTierType.BuyBack).Sum(i => i.LineTotal);
        total -= await ApplyPromotionAsync(job, items, sold, ct);
        if (total > 0 && await _db.Customers.AnyAsync(c => c.Id == job.CustomerId && c.Type == CustomerType.Company, ct))

        // Companies pay VAT on top of the price.
        if (await _db.Customers.AnyAsync(c => c.Id == job.CustomerId && c.Type == CustomerType.Company, ct))
            total += Math.Round(total * VatRate, 2, MidpointRounding.AwayFromZero);

        job.TotalAmount = total;
    }

    /// Writes this job's claims and returns the money taken off. Saved with the job.
    private async Task<decimal> ApplyPromotionAsync(Job job, IEnumerable<JobItem> items, decimal cap, CancellationToken ct)
    {
        var units = items.Where(i => i.ItemType != ServiceTierType.BuyBack)
            .OrderBy(i => i.CreatedAt).ThenBy(i => i.Id)
            .SelectMany(i => Enumerable.Repeat(new PromoUnit(i.ItemType, i.UnitPrice), i.Qty)).ToList();
        var phone = (await _db.Customers.AsNoTracking().FirstOrDefaultAsync(c => c.Id == job.CustomerId, ct))?.ContactPhone ?? "";
        var outcomes = await PromotionApplier.EvaluateAsync(_db, phone, job.ScheduledDate, job.Id, units, cap, ct);

        var claims = await _db.PromotionClaims.Where(c => c.JobId == job.Id).ToListAsync(ct);
        foreach (var (promotion, result) in outcomes)
        {
            var claim = claims.FirstOrDefault(c => c.PromotionId == promotion.Id);
            if (claim is null) _db.PromotionClaims.Add(claim = new PromotionClaim { JobId = job.Id, PromotionId = promotion.Id });
            claim.CustomerId = job.CustomerId;
            claim.StampsEarned = result.StampsEarned;
            claim.StampsRequired = promotion.StampGoal ?? 1;
            claim.RewardUnits = result.RewardUnits;
            claim.DiscountAmount = result.Discount;
        }
        _db.PromotionClaims.RemoveRange(claims.Where(c => outcomes.All(o => o.Promotion.Id != c.PromotionId)));

        return outcomes.Sum(o => o.Result.Discount);
    }

    private async Task<List<PromotionDiscountDto>> PromotionsOfAsync(Guid jobId, CancellationToken ct)
    {
        var claims = await _db.PromotionClaims.AsNoTracking()
            .Where(c => c.JobId == jobId && c.DiscountAmount > 0).ToListAsync(ct);
        var ids = claims.Select(c => c.PromotionId).ToList();
        var promotions = await _db.Promotions.IgnoreQueryFilters().AsNoTracking()
            .Where(p => ids.Contains(p.Id)).OrderBy(p => p.CreatedAt).ToListAsync(ct);
        return promotions
            .Select(p => new PromotionDiscountDto(p.Name, claims.Where(c => c.PromotionId == p.Id).Sum(c => c.DiscountAmount)))
            .ToList();
    }

    /// Rejects ids that belong to another job (or don't exist), and the same id sent twice.
    private static void EnsureKnownIds(IEnumerable<Guid?> sent, ICollection<Guid> known)
    {
        var ids = sent.Where(id => id is not null).Select(id => id!.Value).ToList();
        if (ids.Count != ids.Distinct().Count()) throw new BadRequestException("The same row was sent twice.");
        if (ids.Any(id => !known.Contains(id))) throw new NotFoundException("Row not found on this job.");
    }

    // ------------------------------------------------------------ booking helpers

    private async Task FillBookingAsync(Job job, JobRequest r, CancellationToken ct)
    {
        var timeSlot = Check.Optional(r.TimeSlot, 200, "Time");
        if (r.Finalize && timeSlot is null) throw new BadRequestException("Time is required.");
        if (!await _db.Customers.AnyAsync(c => c.Id == r.CustomerId, ct))
            throw new BadRequestException("Customer not found.");
        if (r.PlaceId is { } placeId &&
            !await _db.CustomerPlaces.AnyAsync(p => p.Id == placeId && p.CustomerId == r.CustomerId, ct))
            throw new BadRequestException("That place does not belong to this customer.");
        if (r.TeamId is { } teamId && !await _db.Teams.AnyAsync(t => t.Id == teamId, ct))
            throw new BadRequestException("Team not found.");

        job.CustomerId = r.CustomerId;
        job.PlaceId = r.PlaceId;
        job.TeamId = r.TeamId;
        job.ScheduledDate = r.ScheduledDate;
        job.TimeSlot = timeSlot;

        if (r.Finalize)
        {
            job.DraftStatus = DraftStatus.Finalized;
            job.JobNumber ??= await NextJobNumberAsync(r.ScheduledDate, ct);
        }
    }

    /// AJS-26000001 = year 2026, first job of that year.
    private async Task<string> NextJobNumberAsync(DateOnly date, CancellationToken ct)
    {
        var prefix = $"AJS-{date.Year % 100:D2}";

        // IgnoreQueryFilters: include deleted jobs, so a number is never reused.
        var last = await _db.Jobs.IgnoreQueryFilters()
            .Where(j => j.JobNumber != null && j.JobNumber.StartsWith(prefix))
            .OrderByDescending(j => j.JobNumber)   // fixed width, so text order = number order
            .Select(j => j.JobNumber)
            .FirstOrDefaultAsync(ct);

        var next = last is null ? 1 : int.Parse(last[prefix.Length..]) + 1;
        return $"{prefix}{next:D6}";
    }

    /// The unique index on job_number is the safety net if two admins finalize at the same moment.
    private async Task SaveWithJobNumberAsync(CancellationToken ct)
    {
        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw new ConflictException("Could not save the job (the job number may have just been taken). Try again.");
        }
    }
}