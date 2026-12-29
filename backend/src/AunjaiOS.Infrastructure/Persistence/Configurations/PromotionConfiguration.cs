using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// PromotionConfiguration.cs
public class PromotionConfiguration : IEntityTypeConfiguration<Promotion>
{
    public void Configure(EntityTypeBuilder<Promotion> b)
    {
        b.HasIndex(x => x.Code).IsUnique().HasFilter("is_deleted = false");
        b.Property(x => x.ConditionTypes).HasColumnType("jsonb").HasDefaultValue("[]");
        b.Property(x => x.DiscountTypes).HasColumnType("jsonb").HasDefaultValue("[]");
        b.Property(x => x.Note).HasMaxLength(500);
    }
}