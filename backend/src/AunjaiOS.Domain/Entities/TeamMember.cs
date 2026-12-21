// TeamMember.cs
namespace AunjaiOS.Domain.Entities;

public class TeamMember : BaseEntity
{
    public Guid TeamId { get; set; }
    public Team Team { get; set; } = null!;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public MemberRole MemberRole { get; set; } = MemberRole.Tech;
    public MemberStatus Status { get; set; } = MemberStatus.Available;
    public decimal CommissionPct { get; set; }            // editable by admin/owner

    public Guid? CommissionUpdatedByUserId { get; set; }
    public User? CommissionUpdatedByUser { get; set; }
}