// TeamEquipmentStatus.cs
namespace AunjaiOS.Domain.Entities;

public class TeamEquipmentStatus : BaseEntity
{
    public Guid TeamId { get; set; }
    public Team Team { get; set; } = null!;

    public Guid EquipmentItemId { get; set; }
    public EquipmentItem EquipmentItem { get; set; } = null!;

    public EquipmentStatus Status { get; set; } = EquipmentStatus.Ready;
}