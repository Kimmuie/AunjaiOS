// JobItem.cs
namespace AunjaiOS.Domain.Entities;

public class JobItem : BaseEntity
{
    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public Guid? ServiceId { get; set; }
    public Service? Service { get; set; }
    public Guid? ServiceTierId { get; set; }
    public ServiceTier? ServiceTier { get; set; }

    // Snapshot values: copied at booking time so later price edits don't rewrite old jobs.
    public ServiceTierType ItemType { get; set; }
    public AcType? AcType { get; set; }
    public int? Btu { get; set; }
    public int Qty { get; set; } = 1;
    public string? Brand { get; set; }
    public string? Model { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
    public string? Note { get; set; }

    public string? ExtraFields { get; set; }              // jsonb: fields specific to one item type
    public string? LeadChange { get; set; }   // jsonb: set when a team leader edits the row
}