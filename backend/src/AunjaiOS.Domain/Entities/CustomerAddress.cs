using AunjaiOS.Domain.Common;

namespace AunjaiOS.Domain.Entities;

public class CustomerAddress : BaseEntity
{
    public Guid CustomerId { get; set; }                       // foreign key
    public Customer Customer { get; set; } = null!;            // navigation back to parent
    public string AddressLine { get; set; } = string.Empty;
}