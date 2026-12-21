// CommissionLine.cs
namespace AunjaiOS.Domain.Entities;

public class CommissionLine : BaseEntity
{
    public Guid CommissionRunId { get; set; }
    public CommissionRun CommissionRun { get; set; } = null!;

    public Guid TeamId { get; set; }
    public Team Team { get; set; } = null!;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public Guid? JobItemId { get; set; }
    public JobItem? JobItem { get; set; }

    public CommissionType CommissionType { get; set; }
    public decimal CommissionValue { get; set; }
    public decimal BaseAmount { get; set; }
    public decimal CommissionAmount { get; set; }
}