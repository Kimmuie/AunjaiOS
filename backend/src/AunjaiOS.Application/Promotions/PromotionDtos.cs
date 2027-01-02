namespace AunjaiOS.Application.Promotions;

public record PromotionDto(
    Guid Id, string Name, PromotionType PromoType, int StampGoal, decimal DiscountValue,
    IReadOnlyList<ServiceTierType> ConditionTypes, IReadOnlyList<ServiceTierType> DiscountTypes,
    string Note, DateOnly StartDate, DateOnly EndDate, bool IsActive);

public record PromotionRequest(
    string Name, PromotionType PromoType, int StampGoal, decimal DiscountValue,
    List<ServiceTierType>? ConditionTypes, List<ServiceTierType>? DiscountTypes,
    string Note, DateOnly StartDate, DateOnly EndDate);

public record SetPromotionActiveRequest(bool IsActive);

public record PromotionCustomerDto(
    string Code, string Name, string Phone, string Address, int Stamps, int Times,
    CustomerType Type, string? TaxId, string? CompanyAddress, string? LineId, string? Facebook, IReadOnlyList<string> Places);
public record PromotionUsageDto(int Units, decimal Amount, IReadOnlyList<PromotionCustomerDto> Customers);

public record PromotionPreviewItem(ServiceTierType Type, int Qty, decimal UnitPrice);
public record PromotionPreviewRequest(string? Phone, DateOnly Date, Guid? JobId, List<PromotionPreviewItem>? Items, decimal OtherCharges);
public record CustomerCardDto(Guid CustomerId, string HolderCode, Guid PromotionId, string Name, int Stamps, int Goal);

/// One stamp card as a technician sees it after a job.
public record JobStampCardDto(
    Guid PromotionId, string Name, int Stamps, int Goal, decimal Discount, string Note, DateOnly EndDate,
    string Code, string CustomerName, string Address, CustomerType Type);

public record PromotionDiscountDto(string Name, decimal Amount);