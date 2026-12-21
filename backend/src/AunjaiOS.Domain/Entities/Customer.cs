// Customer.cs
namespace AunjaiOS.Domain.Entities;

public class Customer : BaseEntity
{
    public string Code { get; set; } = string.Empty;      // CUS-00001 (generation comes later)
    public string Name { get; set; } = string.Empty;
    public CustomerType Type { get; set; }
    public string? TaxId { get; set; }
    public string? CompanyAddress { get; set; }
    public string? LineId { get; set; }
    public string? Facebook { get; set; }
    public string ContactPhone { get; set; } = string.Empty;
    public string? Notes { get; set; }

    public ICollection<CustomerPlace> Places { get; set; } = new List<CustomerPlace>();
}