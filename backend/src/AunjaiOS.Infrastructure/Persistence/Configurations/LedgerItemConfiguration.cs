using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// LedgerItemConfiguration.cs
public class LedgerItemConfiguration : IEntityTypeConfiguration<LedgerItem>
{
    public void Configure(EntityTypeBuilder<LedgerItem> b) =>
        b.HasIndex(x => new { x.CategoryId, x.Name }).IsUnique().HasFilter("is_deleted = false");
}