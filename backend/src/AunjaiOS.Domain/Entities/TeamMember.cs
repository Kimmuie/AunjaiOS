using System.ComponentModel.DataAnnotations.Schema;

namespace AunjaiOS.Domain.Entities;

public class TeamMember : BaseEntity
{
    public Guid TeamId { get; set; }
    public Team Team { get; set; } = null!;

    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public MemberRole MemberRole { get; set; } = MemberRole.Tech;
    public decimal CommissionPct { get; set; }            // not used by commission: it is split equally

    public Guid? CommissionUpdatedByUserId { get; set; }
    public User? CommissionUpdatedByUser { get; set; }

    /// The day this person was marked ลางาน. It only counts on that day,
    /// so everyone is มาทำงาน again the next morning without any scheduled task.
    public DateOnly? AbsentOn { get; set; }

    [NotMapped]
    public MemberStatus Status
    {
        get => StatusFrom(AbsentOn);
        set => AbsentOn = value == MemberStatus.Absent ? ThaiTime.Today : null;
    }

    public static MemberStatus StatusFrom(DateOnly? absentOn) =>
        absentOn == ThaiTime.Today ? MemberStatus.Absent : MemberStatus.Available;
}