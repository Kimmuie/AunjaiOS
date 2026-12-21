// ServiceTier.cs
namespace AunjaiOS.Domain.Entities;

/// A CELL of the pricing table: one service sold in one way (normal wash, repair, install…).
public class ServiceTier : BaseEntity
{
    public Guid ServiceId { get; set; }
    public Service Service { get; set; } = null!;

    public ServiceTierType TierType { get; set; }
    public decimal? Price { get; set; }                   // null when IsCustomPrice
    public bool IsCustomPrice { get; set; }               // "กำหนดเอง"
    public int? ServiceScheduleMonths { get; set; }       // กำหนดการบริการ
    public int? WarrantyMonths { get; set; }              // เงื่อนไขประกัน
    public CommissionType CommissionType { get; set; }
    public decimal CommissionValue { get; set; }          // 10 (%) or 300 (baht)
}