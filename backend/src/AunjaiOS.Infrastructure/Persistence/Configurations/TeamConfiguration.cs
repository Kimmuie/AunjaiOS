using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;

// TeamConfiguration.cs
public class TeamConfiguration : IEntityTypeConfiguration<Team>
{
    public void Configure(EntityTypeBuilder<Team> b) =>
        b.HasIndex(x => x.TeamName).IsUnique().HasFilter("is_deleted = false");
}