using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// CustomerConfiguration.cs
public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> b)
    {
        b.Property(x => x.CompanyAddress).HasMaxLength(500);
        b.Property(x => x.Notes).HasMaxLength(1000);
        b.HasIndex(x => x.Code).IsUnique().HasFilter("is_deleted = false");
    }
}