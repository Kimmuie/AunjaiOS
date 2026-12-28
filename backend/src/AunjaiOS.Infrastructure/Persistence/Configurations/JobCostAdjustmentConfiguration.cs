using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// JobCostAdjustmentConfiguration.cs
public class JobCostAdjustmentConfiguration : IEntityTypeConfiguration<JobCostAdjustment>
{
    public void Configure(EntityTypeBuilder<JobCostAdjustment> b)
    {
        b.Property(x => x.Note).HasMaxLength(500);
        b.Property(x => x.ExtraFields).HasColumnType("jsonb");
        b.Property(x => x.LeadChange).HasColumnType("jsonb");   
    }
}