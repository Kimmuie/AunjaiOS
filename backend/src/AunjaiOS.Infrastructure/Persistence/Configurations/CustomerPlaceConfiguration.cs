using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;

// CustomerPlaceConfiguration.cs
public class CustomerPlaceConfiguration : IEntityTypeConfiguration<CustomerPlace>
{
    public void Configure(EntityTypeBuilder<CustomerPlace> b)
    {
        b.Property(x => x.PlaceName).HasMaxLength(500);
        b.Property(x => x.GoogleMapsUrl).HasMaxLength(1000);
        b.Property(x => x.Lat).HasPrecision(9, 6);   // overrides the global (12,2): coordinates need 6 decimals
        b.Property(x => x.Lng).HasPrecision(9, 6);
    }
}