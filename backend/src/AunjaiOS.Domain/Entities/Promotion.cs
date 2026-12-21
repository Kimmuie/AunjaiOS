// Promotion.cs
namespace AunjaiOS.Domain.Entities;

public class Promotion : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public PromotionType PromoType { get; set; }
    public decimal? DiscountValue { get; set; }
    public decimal? MinSpend { get; set; }
    public int? StampGoal { get; set; }                   // e.g. 5 or 6
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public bool IsActive { get; set; } = true;
}