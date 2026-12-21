using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// LedgerEntryConfiguration.cs
public class LedgerEntryConfiguration : IEntityTypeConfiguration<LedgerEntry>
{
    public void Configure(EntityTypeBuilder<LedgerEntry> b)
    {
        b.Property(x => x.Note).HasMaxLength(500);
        b.HasIndex(x => x.EntryDate);        // finance pages filter by date constantly
    }
}