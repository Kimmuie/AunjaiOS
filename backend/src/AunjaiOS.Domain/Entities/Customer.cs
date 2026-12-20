using AunjaiOS.Domain.Common;
using AunjaiOS.Domain.Enums;

namespace AunjaiOS.Domain.Entities;

public class Customer : BaseEntity
{
    public string Code { get; set; } = string.Empty;   // e.g. CUS-00001 (generation comes later)
    public string Name { get; set; } = string.Empty;
    public CustomerType Type { get; set; }
    public string Phone { get; set; } = string.Empty;
    public string? LineId { get; set; }                // "?" = nullable/optional
    public string? Facebook { get; set; }

    // One customer -> many addresses (matches your customer page).
    public ICollection<CustomerAddress> Addresses { get; set; } = new List<CustomerAddress>();
}