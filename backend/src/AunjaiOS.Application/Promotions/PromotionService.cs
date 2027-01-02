using AunjaiOS.Domain.Common;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace AunjaiOS.Application.Promotions;

public interface IPromotionService
{
    Task<List<PromotionDto>> ListAsync(CancellationToken ct);
    Task<PromotionDto> CreateAsync(PromotionRequest request, CancellationToken ct);
    Task<PromotionDto> UpdateAsync(Guid id, PromotionRequest request, CancellationToken ct);
    Task SetActiveAsync(Guid id, bool isActive, CancellationToken ct);
    Task<PromotionUsageDto> UsageAsync(Guid id, CancellationToken ct);
    Task<List<CustomerCardDto>> CardsAsync(CancellationToken ct);
    Task<List<JobStampCardDto>> CardsOfPhoneAsync(string phone, CancellationToken ct);
    Task<List<PromotionDiscountDto>> PreviewAsync(PromotionPreviewRequest request, CancellationToken ct);
}

public class PromotionService : IPromotionService
{
    // Enums are stored as text, so reordering the enum later cannot change old rows.
    private static readonly JsonSerializerOptions Json = new() { Converters = { new JsonStringEnumConverter() } };

    private readonly IApplicationDbContext _db;

    public PromotionService(IApplicationDbContext db) => _db = db;

    public async Task<List<PromotionDto>> ListAsync(CancellationToken ct)
    {
        var rows = await _db.Promotions.AsNoTracking().OrderByDescending(p => p.CreatedAt).ToListAsync(ct);
        return rows.Select(ToDto).ToList();
    }

    public async Task<PromotionDto> CreateAsync(PromotionRequest r, CancellationToken ct)
    {
        var promotion = new Promotion();
        promotion.Code = $"PRM-{promotion.Id.ToString("N")[^8..].ToUpperInvariant()}";
        Fill(promotion, r);
        _db.Promotions.Add(promotion);
        await _db.SaveChangesAsync(ct);
        return ToDto(promotion);
    }

    public async Task<PromotionDto> UpdateAsync(Guid id, PromotionRequest r, CancellationToken ct)
    {
        var promotion = await FindAsync(id, ct);
        Fill(promotion, r);
        await _db.SaveChangesAsync(ct);
        return ToDto(promotion);
    }

    public async Task SetActiveAsync(Guid id, bool isActive, CancellationToken ct)
    {
        var promotion = await FindAsync(id, ct);
        promotion.IsActive = isActive;
        await _db.SaveChangesAsync(ct);
    }

    /// Totals and customers, counted from completed jobs only.
    public async Task<PromotionUsageDto> UsageAsync(Guid id, CancellationToken ct)
    {
        var promotion = await FindAsync(id, ct);
        var goal = promotion.StampGoal ?? 1;

        var claims = await _db.PromotionClaims.AsNoTracking().Where(c => c.PromotionId == id && c.JobId != null).ToListAsync(ct);
        var jobIds = claims.Select(c => c.JobId!.Value).ToList();
        var jobs = (await _db.Jobs.AsNoTracking()
                .Where(j => jobIds.Contains(j.Id) && j.Status == JobStatus.Completed).ToListAsync(ct))
            .ToDictionary(j => j.Id);
        var done = claims.Where(c => jobs.ContainsKey(c.JobId!.Value)).ToList();

        var customerIds = done.Select(c => c.CustomerId).ToList();
        var customers = (await _db.Customers.AsNoTracking().Where(c => customerIds.Contains(c.Id)).ToListAsync(ct))
            .ToDictionary(c => c.Id);
        var places = await _db.CustomerPlaces.AsNoTracking().Where(p => customerIds.Contains(p.CustomerId)).ToListAsync(ct);

        var rows = done.Where(c => customers.ContainsKey(c.CustomerId))
            .GroupBy(c => PromotionApplier.Digits(customers[c.CustomerId].ContactPhone))
            .Select(group =>
            {
                var latest = group.OrderByDescending(c => jobs[c.JobId!.Value].ScheduledDate).First();
                var customer = customers[latest.CustomerId];
                var place = places.FirstOrDefault(p => p.Id == jobs[latest.JobId!.Value].PlaceId)
                    ?? places.Where(p => p.CustomerId == customer.Id).OrderByDescending(p => p.IsDefault).FirstOrDefault();
                var stamps = group.Sum(c => c.StampsEarned - c.StampsRequired * c.RewardUnits);
                return new PromotionCustomerDto(customer.Code, customer.Name, customer.ContactPhone,
                    place?.PlaceName ?? "", Math.Clamp(stamps, 0, goal),
                    // A card counts every reward; สิทธิพิเศษ counts the visits that used it.
                    promotion.PromoType == PromotionType.StampCard ? group.Sum(c => c.RewardUnits) : group.Count(c => c.RewardUnits > 0),
                    customer.Type, customer.TaxId, customer.CompanyAddress, customer.LineId, customer.Facebook,
                    places.Where(p => p.CustomerId == customer.Id).Select(p => p.PlaceName).ToList());
            })
            .ToList();

        return new PromotionUsageDto(done.Sum(c => c.RewardUnits), done.Sum(c => c.DiscountAmount), rows);
    }

    /// Every stamp card that has at least one stamp, for the customer page.
    /// Switched-off and expired cards are left out: their stamps cannot be used any more.
    public async Task<List<CustomerCardDto>> CardsAsync(CancellationToken ct)
    {
        var today = ThaiTime.Today;
        var promotions = await _db.Promotions.AsNoTracking()
            .Where(p => p.PromoType == PromotionType.StampCard && p.IsActive && p.EndDate >= today)
            .OrderBy(p => p.CreatedAt).ToListAsync(ct);
        var customers = await _db.Customers.AsNoTracking().ToListAsync(ct);

        var cards = new List<CustomerCardDto>();
        foreach (var promotion in promotions)
        {
            // Same counting as the popup, so both always agree.
            var usage = await UsageAsync(promotion.Id, ct);
            foreach (var holder in usage.Customers.Where(h => h.Stamps > 0))
            {
                // One person can have several customer records with the same phone number.
                var digits = PromotionApplier.Digits(holder.Phone);
                cards.AddRange(customers.Where(c => PromotionApplier.Digits(c.ContactPhone) == digits)
                    .Select(c => new CustomerCardDto(c.Id, holder.Code, promotion.Id, promotion.Name, holder.Stamps, promotion.StampGoal ?? 1)));
            }
        }
        return cards;
    }

    /// The stamp cards one phone number has collected on.
    public async Task<List<JobStampCardDto>> CardsOfPhoneAsync(string phone, CancellationToken ct)
    {
        var cards = new List<JobStampCardDto>();
        var digits = PromotionApplier.Digits(phone);
        if (digits.Length == 0) return cards;   // stamps follow the phone number

        var today = ThaiTime.Today;
        var promotions = await _db.Promotions.AsNoTracking()
            .Where(p => p.PromoType == PromotionType.StampCard && p.IsActive && p.EndDate >= today)
            .OrderBy(p => p.CreatedAt).ToListAsync(ct);

        foreach (var p in promotions)
        {
            // Same counting as the office's promotion popup.
            var usage = await UsageAsync(p.Id, ct);
            var holder = usage.Customers.FirstOrDefault(h => PromotionApplier.Digits(h.Phone) == digits);
            if (holder is not null)
                cards.Add(new(p.Id, p.Name, holder.Stamps, p.StampGoal ?? 1, p.DiscountValue ?? 0, p.Note,
                    p.EndDate ?? default, holder.Code, holder.Name, holder.Address, holder.Type));
        }
        return cards;
    }

    /// The discounts the booking form shows before the job is saved.
    public async Task<List<PromotionDiscountDto>> PreviewAsync(PromotionPreviewRequest r, CancellationToken ct)
    {
        var rows = r.Items ?? [];
        if (rows.Count > 100 || rows.Any(i => i.Qty is < 1 or > 100)) throw new BadRequestException("Items are not valid.");

        var units = rows.Where(i => i.Type != ServiceTierType.BuyBack)
            .SelectMany(i => Enumerable.Repeat(new PromoUnit(i.Type, i.UnitPrice), i.Qty)).ToList();
        var cap = rows.Where(i => i.Type != ServiceTierType.BuyBack).Sum(i => i.UnitPrice * i.Qty) + r.OtherCharges;

        var outcomes = await PromotionApplier.EvaluateAsync(_db, r.Phone ?? "", r.Date, r.JobId, units, cap, ct);
        return outcomes.Where(o => o.Result.Discount > 0)
            .Select(o => new PromotionDiscountDto(o.Promotion.Name, o.Result.Discount)).ToList();
    }

    public static PromoRule RuleOf(Promotion p) => new(p.PromoType, p.StampGoal ?? 1, p.DiscountValue ?? 0,
        JsonSerializer.Deserialize<List<ServiceTierType>>(p.ConditionTypes, Json)!,
        JsonSerializer.Deserialize<List<ServiceTierType>>(p.DiscountTypes, Json)!);

    private async Task<Promotion> FindAsync(Guid id, CancellationToken ct) =>
        await _db.Promotions.FirstOrDefaultAsync(p => p.Id == id, ct)
        ?? throw new NotFoundException("Promotion not found.");

    private static void Fill(Promotion p, PromotionRequest r)
    {
        if (r.PromoType is not (PromotionType.StampCard or PromotionType.DiscountAmount))
            throw new BadRequestException("Promotion type is not valid.");
        var isCard = r.PromoType == PromotionType.StampCard;
        if (isCard && r.StampGoal is < 2 or > 30)
            throw new BadRequestException("A stamp card needs 2 to 30 stamps.");
        if (r.DiscountValue is <= 0 or > 1_000_000) throw new BadRequestException("Discount is not valid.");
        if (r.EndDate < r.StartDate) throw new BadRequestException("The end date is before the start date.");

        p.Name = Check.Required(r.Name, 200, "Name");
        p.Note = Check.Required(r.Note, 500, "Note");
        p.PromoType = r.PromoType;
        p.StampGoal = isCard ? r.StampGoal : 1;          // สิทธิพิเศษ is used at once
        p.DiscountValue = r.DiscountValue;
        p.ConditionTypes = Write(r.ConditionTypes, "Choose the services that count.");
        p.DiscountTypes = Write(r.DiscountTypes, "Choose the services to discount.");
        p.StartDate = r.StartDate;
        p.EndDate = r.EndDate;
    }

    private static string Write(List<ServiceTierType>? types, string whenEmpty)
    {
        if (types is null || types.Count == 0) throw new BadRequestException(whenEmpty);
        if (types.Any(t => !Enum.IsDefined(t))) throw new BadRequestException("Service type is not valid.");
        return JsonSerializer.Serialize(types.Distinct(), Json);
    }

    private static PromotionDto ToDto(Promotion p) => new(
        p.Id, p.Name, p.PromoType, p.StampGoal ?? 1, p.DiscountValue ?? 0,
        JsonSerializer.Deserialize<List<ServiceTierType>>(p.ConditionTypes, Json)!,
        JsonSerializer.Deserialize<List<ServiceTierType>>(p.DiscountTypes, Json)!,
        p.Note, p.StartDate ?? default, p.EndDate ?? default, p.IsActive);
}