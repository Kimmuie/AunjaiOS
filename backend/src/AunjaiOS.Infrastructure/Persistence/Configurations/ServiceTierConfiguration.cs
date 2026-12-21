using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// ServiceTierConfiguration.cs
public class ServiceTierConfiguration : IEntityTypeConfiguration<ServiceTier>
{
    // A service has at most one tier of each type (one cell per row/column).
    public void Configure(EntityTypeBuilder<ServiceTier> b) =>
        b.HasIndex(x => new { x.ServiceId, x.TierType }).IsUnique().HasFilter("is_deleted = false");
}