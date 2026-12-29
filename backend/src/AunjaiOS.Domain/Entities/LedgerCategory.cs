// LedgerCategory.cs
namespace AunjaiOS.Domain.Entities;

public class LedgerCategory : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Color { get; set; } = "Gray"; 
    public Guid? UpdatedByUserId { get; set; }
    public User? UpdatedByUser { get; set; }

    public ICollection<LedgerItem> Items { get; set; } = new List<LedgerItem>();
}