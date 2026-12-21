namespace AunjaiOS.Domain.Enums;

public enum AcType { Wall, Ceiling, Concealed, FourWay }  // ผนัง / แขวน / เปลือยฝังฝ้า / 4 ทิศทาง
public enum CommissionType { Percent, Fixed }
public enum PromotionType { StampCard, DiscountPercent, DiscountAmount, Bundle }

// Used by BOTH ServiceTier.TierType and JobItem.ItemType
public enum ServiceTierType
{
    Normal, Special, CoilHang, MajorWash, Repair, Uninstall,
    Install, BuyInstall, BuyBack, Inspect, SpecialCase
}