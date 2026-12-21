using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// TeamEquipmentStatusConfiguration.cs
public class TeamEquipmentStatusConfiguration : IEntityTypeConfiguration<TeamEquipmentStatus>
{
    public void Configure(EntityTypeBuilder<TeamEquipmentStatus> b) =>
        b.HasIndex(x => new { x.TeamId, x.EquipmentItemId }).IsUnique().HasFilter("is_deleted = false");
}