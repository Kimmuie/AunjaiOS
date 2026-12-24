using System.Text.RegularExpressions;

namespace AunjaiOS.Application.Catalog;

public class CatalogService : ICatalogService
{
    private static readonly Regex CodePattern = new(@"^[A-Z0-9_\-]{2,50}$", RegexOptions.Compiled);

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public CatalogService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // ------------------------------------------------------------ queries

    public async Task<CatalogMatrixDto> GetMatrixAsync(bool includeInactive, CancellationToken ct)
    {
        var servicesQuery = _db.Services.AsNoTracking();
        if (!includeInactive) servicesQuery = servicesQuery.Where(s => s.IsActive);
        var services = await servicesQuery.ToListAsync(ct);

        var ids = services.Select(s => s.Id).ToList();
        var tiers = await _db.ServiceTiers.AsNoTracking().Where(t => ids.Contains(t.ServiceId)).ToListAsync(ct);

        // Sorted in memory (tiny tables) so enums sort by their declared order: Wall, Ceiling, ... not alphabetically.
        var rules = tiers.GroupBy(t => t.TierType).OrderBy(g => g.Key)
            .Select(g => ToRule(g.Key, g.ToList())).ToList();

        var rows = services.OrderBy(s => s.AcType).ThenBy(s => s.BtuMin ?? 0).ThenBy(s => s.Name)
            .Select(s => ToDto(s, tiers.Where(t => t.ServiceId == s.Id))).ToList();

        return new CatalogMatrixDto(rules, rows);
    }

    public async Task<ServiceDto> GetServiceAsync(Guid id, CancellationToken ct)
    {
        var service = await _db.Services.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id, ct)
                      ?? throw new NotFoundException("Service not found.");
        var tiers = await _db.ServiceTiers.AsNoTracking().Where(t => t.ServiceId == id).ToListAsync(ct);
        return ToDto(service, tiers);
    }

    // ------------------------------------------------------------ service commands

    public async Task<ServiceDto> CreateServiceAsync(ServiceRequest r, CancellationToken ct)
    {
        var service = new Service();
        await FillServiceAsync(service, r, ct);

        _db.Services.Add(service);
        await _db.SaveChangesAsync(ct);
        return await GetServiceAsync(service.Id, ct);
    }

    public async Task<ServiceDto> UpdateServiceAsync(Guid id, ServiceRequest r, CancellationToken ct)
    {
        var service = await FindServiceAsync(id, ct);
        await FillServiceAsync(service, r, ct);

        await _db.SaveChangesAsync(ct);
        return await GetServiceAsync(id, ct);
    }

    public async Task DeleteServiceAsync(Guid id, CancellationToken ct)
    {
        var service = await _db.Services.Include(s => s.Tiers).FirstOrDefaultAsync(s => s.Id == id, ct)
                      ?? throw new NotFoundException("Service not found.");

        if (await _db.JobItems.AnyAsync(i => i.ServiceId == id, ct))
            throw new ConflictException("This service is used by jobs. Set it to inactive instead of deleting it.");

        _db.ServiceTiers.RemoveRange(service.Tiers);
        _db.Services.Remove(service);   // soft delete
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ tier (price cell) commands

    public async Task<TierCellDto> UpsertTierAsync(Guid serviceId, ServiceTierType tierType, TierRequest r, CancellationToken ct)
    {
        if (!Enum.IsDefined(tierType)) throw new BadRequestException("Tier type is not valid.");
        await FindServiceAsync(serviceId, ct);

        var (price, custom) = ValidatePrice(r.Price, r.IsCustomPrice);
        if (r.Rule is not null) RequireOwner();   // rules are an owner decision

        var tier = await _db.ServiceTiers
            .FirstOrDefaultAsync(t => t.ServiceId == serviceId && t.TierType == tierType, ct);

        if (tier is null)
        {
            tier = new ServiceTier { ServiceId = serviceId, TierType = tierType };

            if (r.Rule is not null)
            {
                ApplyRule(tier, r.Rule);
            }
            else
            {
                // Copy the column's rule from an existing tier of the same type
                var template = await _db.ServiceTiers.AsNoTracking()
                    .Where(t => t.TierType == tierType)
                    .OrderBy(t => t.CreatedAt).ThenBy(t => t.Id)
                    .FirstOrDefaultAsync(ct)
                    ?? throw new BadRequestException(
                        "This is the first tier of this type: an owner must provide a 'rule' (commission, warranty, schedule).");

                tier.CommissionType = template.CommissionType;
                tier.CommissionValue = template.CommissionValue;
                tier.WarrantyMonths = template.WarrantyMonths;
                tier.ServiceScheduleMonths = template.ServiceScheduleMonths;
            }

            _db.ServiceTiers.Add(tier);   // explicit Add: this row is NEW
        }
        else if (r.Rule is not null)
        {
            ApplyRule(tier, r.Rule);
        }

        tier.Price = price;
        tier.IsCustomPrice = custom;

        await _db.SaveChangesAsync(ct);
        return ToCell(tier);
    }

    public async Task DeleteTierAsync(Guid serviceId, ServiceTierType tierType, CancellationToken ct)
    {
        await FindServiceAsync(serviceId, ct);
        var tier = await _db.ServiceTiers.FirstOrDefaultAsync(t => t.ServiceId == serviceId && t.TierType == tierType, ct)
                   ?? throw new NotFoundException("This service has no tier of that type.");

        if (await _db.JobItems.AnyAsync(i => i.ServiceTierId == tier.Id, ct))
            throw new ConflictException("This price is used by jobs and cannot be removed.");

        _db.ServiceTiers.Remove(tier);
        await _db.SaveChangesAsync(ct);
    }

    public async Task<TierRuleDto> SetRuleAsync(ServiceTierType tierType, TierRuleRequest r, CancellationToken ct)
    {
        if (!Enum.IsDefined(tierType)) throw new BadRequestException("Tier type is not valid.");
        RequireOwner();
        ValidateRule(r);

        var tiers = await _db.ServiceTiers.Where(t => t.TierType == tierType).ToListAsync(ct);
        if (tiers.Count == 0) throw new NotFoundException("No tiers of this type exist yet.");

        foreach (var t in tiers) ApplyRule(t, r);   // the whole column changes at once
        await _db.SaveChangesAsync(ct);

        return ToRule(tierType, tiers);
    }

    // ------------------------------------------------------------ helpers

    private async Task<Service> FindServiceAsync(Guid id, CancellationToken ct) =>
        await _db.Services.FirstOrDefaultAsync(s => s.Id == id, ct)
        ?? throw new NotFoundException("Service not found.");

    private void RequireOwner()
    {
        if (_currentUser.Role != UserRole.Owner)
            throw new ForbiddenException("Only an owner can change commission, warranty or schedule rules.");
    }

    private async Task FillServiceAsync(Service s, ServiceRequest r, CancellationToken ct)
    {
        var code = Check.Required(r.Code, 50, "Code").ToUpperInvariant();
        if (!CodePattern.IsMatch(code))
            throw new BadRequestException("Code may contain only letters, digits, _ and - (2-50 characters).");

        var name = Check.Required(r.Name, 150, "Name");
        if (!Enum.IsDefined(r.AcType)) throw new BadRequestException("AC type is not valid.");

        if ((r.BtuMin is null) != (r.BtuMax is null))
            throw new BadRequestException("Provide both BTU min and BTU max, or neither.");
        if (r.BtuMin is { } min && r.BtuMax is { } max && (min < 1000 || max > 200000 || min > max))
            throw new BadRequestException("BTU range must be between 1,000 and 200,000, with min not above max.");

        if (await _db.Services.AnyAsync(x => x.Code == code && x.Id != s.Id, ct))
            throw new ConflictException("A service with this code already exists.");

        s.Code = code;
        s.Name = name;
        s.AcType = r.AcType;
        s.BtuMin = r.BtuMin;
        s.BtuMax = r.BtuMax;
        s.IsActive = r.IsActive;
    }

    private static (decimal? Price, bool Custom) ValidatePrice(decimal? price, bool isCustom)
    {
        if (isCustom)
        {
            if (price is not null) throw new BadRequestException("A custom-price tier must not have a fixed price.");
            return (null, true);
        }

        if (price is null) throw new BadRequestException("Price is required unless the tier is custom-priced.");
        var p = Math.Round(price.Value, 2);
        if (p <= 0 || p > 1_000_000m) throw new BadRequestException("Price must be greater than 0 and at most 1,000,000.");
        return (p, false);
    }

    private static void ValidateRule(TierRuleRequest r)
    {
        if (!Enum.IsDefined(r.CommissionType)) throw new BadRequestException("Commission type is not valid.");

        var max = r.CommissionType == CommissionType.Percent ? 100m : 100_000m;
        Check.InRange(r.CommissionValue, 0m, max, "Commission value");

        if (r.WarrantyMonths is < 1 or > 120) throw new BadRequestException("Warranty must be 1-120 months, or empty for none.");
        if (r.ServiceScheduleMonths is < 1 or > 120) throw new BadRequestException("Service schedule must be 1-120 months, or empty for none.");
    }

    private static void ApplyRule(ServiceTier t, TierRuleRequest r)
    {
        ValidateRule(r);
        t.CommissionType = r.CommissionType;
        t.CommissionValue = r.CommissionValue;
        t.WarrantyMonths = r.WarrantyMonths;
        t.ServiceScheduleMonths = r.ServiceScheduleMonths;
    }

    private static TierCellDto ToCell(ServiceTier t) =>
        new(t.Id, t.TierType, t.Price, t.IsCustomPrice, t.CommissionType, t.CommissionValue,
            t.WarrantyMonths, t.ServiceScheduleMonths);

    private static ServiceDto ToDto(Service s, IEnumerable<ServiceTier> tiers) =>
        new(s.Id, s.Code, s.Name, s.AcType, s.BtuMin, s.BtuMax, s.IsActive,
            tiers.OrderBy(t => t.TierType).Select(ToCell).ToList());

    private static TierRuleDto ToRule(ServiceTierType type, List<ServiceTier> tiers)
    {
        var first = tiers.OrderBy(t => t.CreatedAt).ThenBy(t => t.Id).First();
        var uniform = tiers.All(t =>
            t.CommissionType == first.CommissionType && t.CommissionValue == first.CommissionValue &&
            t.WarrantyMonths == first.WarrantyMonths && t.ServiceScheduleMonths == first.ServiceScheduleMonths);

        return new TierRuleDto(type, first.CommissionType, first.CommissionValue,
                               first.WarrantyMonths, first.ServiceScheduleMonths, uniform);
    }
}