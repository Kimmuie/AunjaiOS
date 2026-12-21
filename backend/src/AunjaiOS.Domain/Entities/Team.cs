// Team.cs
namespace AunjaiOS.Domain.Entities;

public class Team : BaseEntity
{
    public string TeamName { get; set; } = string.Empty;
    public string? VehicleUsed { get; set; }

    public ICollection<TeamMember> Members { get; set; } = new List<TeamMember>();
    public ICollection<TeamEquipmentStatus> EquipmentStatuses { get; set; } = new List<TeamEquipmentStatus>();
}