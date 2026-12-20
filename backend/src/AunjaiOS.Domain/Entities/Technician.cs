using AunjaiOS.Domain.Common;
using AunjaiOS.Domain.Enums;

namespace AunjaiOS.Domain.Entities;

public class Technician : BaseEntity
{
    public string FullName { get; set; } = string.Empty;
    public string? Nickname { get; set; }
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? PhotoUrl { get; set; }
    public TechnicianStatus Status { get; set; } = TechnicianStatus.PendingReview;
    public bool IsTeamLead { get; set; }                 // the crown icon in your design

    public Guid? TeamId { get; set; }                    // nullable: a technician may have no team yet
    public Team? Team { get; set; }
}