using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// JobItemConfiguration.cs
public class JobItemConfiguration : IEntityTypeConfiguration<JobItem>
{
    public void Configure(EntityTypeBuilder<JobItem> b)
    {
        b.Property(x => x.Note).HasMaxLength(500);
        b.Property(x => x.ExtraFields).HasColumnType("jsonb");   // flexible JSON per item type
        b.Property(x => x.LeadChange).HasColumnType("jsonb");
    }
}