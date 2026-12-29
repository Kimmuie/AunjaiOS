// Job.cs
namespace AunjaiOS.Domain.Entities;

public class Job : BaseEntity
{
    public string? JobNumber { get; set; }                // null while Draft ("#Draft")

    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public Guid? PlaceId { get; set; }
    public CustomerPlace? Place { get; set; }

    public Guid? TeamId { get; set; }                     // 1 responsible team
    public Team? Team { get; set; }

    public DateOnly ScheduledDate { get; set; }
    public string? TimeSlot { get; set; }
    public TimeOnly ScheduledStart { get; set; }
    public TimeOnly ScheduledEnd { get; set; }

    public JobStatus Status { get; set; } = JobStatus.Pending;
    public DraftStatus DraftStatus { get; set; } = DraftStatus.Draft;
    public decimal TotalAmount { get; set; }              // recalculated by the application
    public string? CompletionCrew { get; set; }   // jsonb
    public decimal? CommissionOverride { get; set; }
    public ICollection<JobItem> Items { get; set; } = new List<JobItem>();
    public ICollection<JobCostAdjustment> CostAdjustments { get; set; } = new List<JobCostAdjustment>();
}