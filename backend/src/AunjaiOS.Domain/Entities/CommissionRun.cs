// CommissionRun.cs
namespace AunjaiOS.Domain.Entities;

public class CommissionRun : BaseEntity
{
    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public DateOnly? PeriodStart { get; set; }
    public DateOnly? PeriodEnd { get; set; }
    public CommissionRunStatus Status { get; set; } = CommissionRunStatus.PendingApprove;
    public decimal? CustomAmount { get; set; }

    public Guid? ApprovedByUserId { get; set; }
    public User? ApprovedByUser { get; set; }
    public DateTime? ApprovedAt { get; set; }             // always UTC

    public ICollection<CommissionLine> Lines { get; set; } = new List<CommissionLine>();
}