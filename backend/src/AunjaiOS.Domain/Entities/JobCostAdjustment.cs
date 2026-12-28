// JobCostAdjustment.cs
namespace AunjaiOS.Domain.Entities;

public class JobCostAdjustment : BaseEntity
{
    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public AdjustmentType AdjType { get; set; }           // Deposit | Discount | ExtraCharge
    public string Description { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public int Qty { get; set; } = 1;
    public decimal Amount { get; set; }
    public string? Note { get; set; }
    public string? ExtraFields { get; set; }              // jsonb
    public string? LeadChange { get; set; }   // jsonb: set when a team leader edits the row
}