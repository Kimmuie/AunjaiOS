namespace AunjaiOS.Application.Finance;

public interface IFinanceService
{
    Task<List<FinanceRowDto>> ListAsync(DateOnly? from, DateOnly? to, CancellationToken ct);
    Task<List<ServiceIncomeDto>> ServiceIncomeAsync(DateOnly from, DateOnly to, CancellationToken ct);
    Task CreateAsync(FinanceRequest request, CancellationToken ct);
    Task UpdateAsync(Guid id, FinanceRequest request, CancellationToken ct);
    Task DeleteAsync(Guid id, CancellationToken ct);
}

// LedgerEntry.Amount means money OUT (that is how commission approval writes it), so income is stored negative.
// The API speaks the other way round, like the screen: income above 0, expense below 0.
public class FinanceService : IFinanceService
{
    // Written by commission approval (CommissionService). They cannot be typed in by hand.
    private const string CommissionItemName = "ค่าคอมมิชชั่นช่าง";
    private const string MonthlyItemName = "ค่าใช้จ่ายรายเดือน";
    private const string StaffCategoryName = "ค่าพนักงาน";
    private const string ServiceCategoryName = "ค่าบริการ";
    private const decimal MaxAmount = 10_000_000m;

    private readonly IApplicationDbContext _db;

    public FinanceService(IApplicationDbContext db) => _db = db;

    public async Task<List<FinanceRowDto>> ListAsync(DateOnly? from, DateOnly? to, CancellationToken ct)
    {
        var start = from ?? DateOnly.MinValue;
        var end = to ?? DateOnly.MaxValue;

        var entries = await _db.LedgerEntries.AsNoTracking()
            .Where(e => e.EntryDate >= start && e.EntryDate <= end)
            .OrderByDescending(e => e.OccurredAt).ToListAsync(ct);
        // Old records keep their names even after the item or category is switched off.
        var categories = (await _db.LedgerCategories.IgnoreQueryFilters().AsNoTracking().ToListAsync(ct))
            .ToDictionary(c => c.Id, c => c.Name);
        var items = (await _db.LedgerItems.IgnoreQueryFilters().AsNoTracking().ToListAsync(ct))
            .ToDictionary(i => i.Id, i => i.Name);

        FinanceSource SourceOf(LedgerEntry e) =>
            categories[e.LedgerCategoryId] != StaffCategoryName ? FinanceSource.Manual
            : items[e.LedgerItemId] == CommissionItemName ? FinanceSource.Commission
            : items[e.LedgerItemId] == MonthlyItemName ? FinanceSource.Monthly
            : FinanceSource.Manual;

        var rows = new List<FinanceRowDto>();

        rows.AddRange(entries.Where(e => SourceOf(e) == FinanceSource.Manual).Select(e => new FinanceRowDto(
            e.Id.ToString(), e.Id, e.EntryDate, FinanceSource.Manual, items[e.LedgerItemId], e.Note,
            categories[e.LedgerCategoryId], e.LedgerCategoryId, e.LedgerItemId, -e.Amount)));

        // Approval writes one entry per person (note "team · name"). The page shows one row per team per day.
        rows.AddRange(entries.Where(e => SourceOf(e) == FinanceSource.Commission)
            .GroupBy(e => (e.EntryDate, Team: (e.Note ?? "").Split(" · ")[0]))
            .Select(g => new FinanceRowDto(
                $"c-{g.Key.EntryDate:yyyyMMdd}-{g.Key.Team}", null, g.Key.EntryDate, FinanceSource.Commission,
                g.Key.Team, NamesIn(g, 1), StaffCategoryName, null, null, -g.Sum(e => e.Amount))));

        rows.AddRange(entries.Where(e => SourceOf(e) == FinanceSource.Monthly)
            .GroupBy(e => e.EntryDate)
            .Select(g => new FinanceRowDto(
                $"m-{g.Key:yyyyMMdd}", null, g.Key, FinanceSource.Monthly, "", NamesIn(g, 0),
                StaffCategoryName, null, null, -g.Sum(e => e.Amount))));

        // Service income is read from the jobs, so a corrected or reopened job is always right.
        var jobs = await _db.Jobs.AsNoTracking()
            .Where(j => j.Status == JobStatus.Completed && j.DraftStatus == DraftStatus.Finalized
                        && j.ScheduledDate >= start && j.ScheduledDate <= end)
            .ToListAsync(ct);
        var customerIds = jobs.Select(j => j.CustomerId).ToList();
        var customers = (await _db.Customers.IgnoreQueryFilters().AsNoTracking()
                .Where(c => customerIds.Contains(c.Id)).ToListAsync(ct))
            .ToDictionary(c => c.Id, c => c.Name);
        rows.AddRange(jobs.Where(j => j.TotalAmount != 0).Select(j => new FinanceRowDto(
            $"j-{j.Id}", null, j.ScheduledDate, FinanceSource.Job, j.JobNumber ?? "", customers.GetValueOrDefault(j.CustomerId),
            ServiceCategoryName, null, null, j.TotalAmount)));

        return rows.OrderByDescending(r => r.Date).ToList();
    }

    /// Splits service income by what was sold. Discounts, promotions and VAT get their own rows,
    /// so the rows add up to the job totals. Hand-typed income is listed under its own name.
    public async Task<List<ServiceIncomeDto>> ServiceIncomeAsync(DateOnly from, DateOnly to, CancellationToken ct)
    {
        var jobs = await _db.Jobs.AsNoTracking()
            .Where(j => j.Status == JobStatus.Completed && j.DraftStatus == DraftStatus.Finalized
                        && j.ScheduledDate >= from && j.ScheduledDate <= to)
            .ToListAsync(ct);
        var ids = jobs.Select(j => j.Id).ToList();
        var items = await _db.JobItems.AsNoTracking().Where(i => ids.Contains(i.JobId)).ToListAsync(ct);
        var costs = await _db.JobCostAdjustments.AsNoTracking().Where(a => ids.Contains(a.JobId)).ToListAsync(ct);
        var claims = await _db.PromotionClaims.AsNoTracking()
            .Where(c => c.JobId != null && ids.Contains(c.JobId.Value)).ToListAsync(ct);

        var rows = new List<ServiceIncomeDto>();
        rows.AddRange(items.GroupBy(i => i.ItemType).Select(g => new ServiceIncomeDto(
            g.Key.ToString(), g.Sum(i => i.Qty),
            g.Key == ServiceTierType.BuyBack ? -g.Sum(i => i.LineTotal) : g.Sum(i => i.LineTotal))));
        var extras = costs.Where(a => a.AdjType == AdjustmentType.ExtraCharge).ToList();
        if (extras.Count > 0)   // all extra charges together, whatever their names
            rows.Add(new ServiceIncomeDto("Extra", extras.Sum(a => a.Qty), extras.Sum(a => a.Amount)));

        var discounts = costs.Where(a => a.AdjType == AdjustmentType.Discount).ToList();
        var discount = discounts.Sum(a => a.Amount);
        var promotion = claims.Sum(c => c.DiscountAmount);
        // What is left of the job totals is the VAT charged to companies.
        var vat = jobs.Sum(j => j.TotalAmount) - rows.Sum(r => r.Amount) + discount + promotion;
        if (discount != 0) rows.Add(new ServiceIncomeDto("Discount", discounts.Count, -discount));
        if (promotion != 0) rows.Add(new ServiceIncomeDto("Promotion", claims.Count(c => c.DiscountAmount > 0), -promotion));
        if (vat != 0) rows.Add(new ServiceIncomeDto("Vat", 0, vat));

        var manual = (await ListAsync(from, to, ct)).Where(r => r.Source == FinanceSource.Manual && r.Amount > 0);
        rows.AddRange(manual.GroupBy(r => r.Title).Select(g => new ServiceIncomeDto(g.Key, g.Count(), g.Sum(r => r.Amount))));

        // A job charge and a hand-typed record may share a name: one row for both.
        return rows.GroupBy(r => r.Name)
            .Select(g => new ServiceIncomeDto(g.Key, g.Sum(r => r.Count), g.Sum(r => r.Amount)))
            .OrderByDescending(r => r.Amount).ToList();
    }

    // Approval notes are "team · name" (commission) or "name · expense" (monthly). The name is the nickname.
    private static string NamesIn(IEnumerable<LedgerEntry> entries, int part) => string.Join(", ",
        entries.Select(e => (e.Note ?? "").Split(" · ").ElementAtOrDefault(part))
            .Where(n => !string.IsNullOrEmpty(n)).Distinct().Order());

    public async Task CreateAsync(FinanceRequest r, CancellationToken ct)
    {
        var entry = new LedgerEntry { OccurredAt = DateTime.UtcNow };
        await FillAsync(entry, r, ct);
        _db.LedgerEntries.Add(entry);
        await _db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Guid id, FinanceRequest r, CancellationToken ct)
    {
        await FillAsync(await FindManualAsync(id, ct), r, ct);
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        _db.LedgerEntries.Remove(await FindManualAsync(id, ct));   // soft delete
        await _db.SaveChangesAsync(ct);
    }

    private async Task<LedgerEntry> FindManualAsync(Guid id, CancellationToken ct)
    {
        var entry = await _db.LedgerEntries.FirstOrDefaultAsync(e => e.Id == id, ct)
                    ?? throw new NotFoundException("Record not found.");
        var item = await _db.LedgerItems.IgnoreQueryFilters().FirstOrDefaultAsync(i => i.Id == entry.LedgerItemId, ct);
        if (item?.Name is CommissionItemName or MonthlyItemName)
            throw new ConflictException("This record comes from an approval and cannot be changed here.");
        return entry;
    }

    private async Task FillAsync(LedgerEntry entry, FinanceRequest r, CancellationToken ct)
    {
        if (r.Amount == 0 || Math.Abs(r.Amount) > MaxAmount) throw new BadRequestException("Amount is not valid.");
        var item = await _db.LedgerItems.FirstOrDefaultAsync(i => i.Id == r.ItemId && i.CategoryId == r.CategoryId, ct)
                   ?? throw new BadRequestException("Choose an item from this category.");
        if (item.Name is CommissionItemName or MonthlyItemName)
            throw new BadRequestException("This item is recorded by the commission page.");

        entry.LedgerCategoryId = r.CategoryId;
        entry.LedgerItemId = item.Id;
        entry.Note = Check.Optional(r.Note, 500, "Note");
        entry.Amount = -Math.Round(r.Amount, 2);
        entry.EntryDate = r.Date;
    }
}