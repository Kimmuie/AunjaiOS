namespace AunjaiOS.Domain.Entities;

/// The คอมฯ เพิ่มเติม typed for a team on one day, kept until it is approved.
public class TeamExtra : BaseEntity
{
    public Guid TeamId { get; set; }
    public DateOnly Date { get; set; }
    public decimal Amount { get; set; }
    public string UserIds { get; set; } = "[]";   // jsonb: who shares it
}
