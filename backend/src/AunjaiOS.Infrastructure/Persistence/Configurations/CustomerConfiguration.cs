using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;

public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> builder)
    {
        builder.Property(c => c.Code).HasMaxLength(20).IsRequired();
        builder.Property(c => c.Name).HasMaxLength(200).IsRequired();
        builder.Property(c => c.Phone).HasMaxLength(30).IsRequired();
        builder.Property(c => c.LineId).HasMaxLength(100);
        builder.Property(c => c.Facebook).HasMaxLength(100);

        // Store the enum as text ("Individual") instead of a number: readable in the DB
        // and safe if you later reorder enum values.
        builder.Property(c => c.Type).HasConversion<string>().HasMaxLength(20);

        // Unique code, but only among non-deleted rows, so a deleted customer's code can be reused.
        builder.HasIndex(c => c.Code).IsUnique().HasFilter("is_deleted = false");

        builder.HasMany(c => c.Addresses)
               .WithOne(a => a.Customer)
               .HasForeignKey(a => a.CustomerId)
               .OnDelete(DeleteBehavior.Cascade);
    }
}