using AunjaiOS.Domain.Common;

namespace AunjaiOS.Domain.Entities;

public class Team : BaseEntity
{
    public string Name { get; set; } = string.Empty;     // "ทีม A"
    public string? VehiclePlate { get; set; }
    public string? VehicleModel { get; set; }

    public ICollection<Technician> Technicians { get; set; } = new List<Technician>();
}