// Promotion.cs
namespace AunjaiOS.Domain.Entities;

public class Promotion : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public PromotionType PromoType { get; set; }          // StampCard = บัตรสะสม, DiscountAmount = สิทธิพิเศษ
    public decimal? DiscountValue { get; set; }           // ส่วนลดสูงสุด (บาท)
    public decimal? MinSpend { get; set; }
    public int? StampGoal { get; set; }                   // บัตรสะสม 2-30, สิทธิพิเศษ always 1
    public string ConditionTypes { get; set; } = "[]";    // jsonb: services that count towards the promotion
    public string DiscountTypes { get; set; } = "[]";     // jsonb: services that get the discount
    public string Note { get; set; } = string.Empty;
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public bool IsActive { get; set; } = true;
}