using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// LedgerCategoryConfiguration.cs
public class LedgerCategoryConfiguration : IEntityTypeConfiguration<LedgerCategory>
{
        public void Configure(EntityTypeBuilder<LedgerCategory> b)
    {
        b.Property(x => x.Color).HasMaxLength(10).HasDefaultValue("Gray");
        b.HasIndex(x => x.Name).IsUnique().HasFilter("is_deleted = false");
    }
}