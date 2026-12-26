using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;

// UserConfiguration.cs
public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> b)
    {
        b.Property(x => x.AvatarUrl).HasMaxLength(500);
        b.Property(x => x.Nickname).HasMaxLength(50);
        // Unique among non-deleted rows only, so a deleted user's email can be reused
        b.HasIndex(x => x.Email).IsUnique().HasFilter("is_deleted = false");
        b.HasIndex(x => x.Phone).IsUnique().HasFilter("is_deleted = false");
    }
}