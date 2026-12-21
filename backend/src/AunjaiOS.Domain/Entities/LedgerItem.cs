// LedgerItem.cs
namespace AunjaiOS.Domain.Entities;

public class LedgerItem : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public Guid CategoryId { get; set; }
    public LedgerCategory Category { get; set; } = null!;

    public Guid? UpdatedByUserId { get; set; }
    public User? UpdatedByUser { get; set; }
}