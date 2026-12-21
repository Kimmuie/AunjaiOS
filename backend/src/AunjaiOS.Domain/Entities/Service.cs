// Service.cs
namespace AunjaiOS.Domain.Entities;

/// A ROW of the pricing table, e.g. "แอร์ผนัง 9000-15000 BTU".
public class Service : BaseEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public AcType AcType { get; set; }
    public int? BtuMin { get; set; }
    public int? BtuMax { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<ServiceTier> Tiers { get; set; } = new List<ServiceTier>();
}