// EquipmentItem.cs
namespace AunjaiOS.Domain.Entities;

public class EquipmentItem : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public Guid? CreatedByUserId { get; set; }            // admin or owner
    public User? CreatedByUser { get; set; }
}