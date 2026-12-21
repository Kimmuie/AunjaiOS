using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;
// JobConfiguration.cs
public class JobConfiguration : IEntityTypeConfiguration<Job>
{
    public void Configure(EntityTypeBuilder<Job> b)
    {
        // Drafts have a NULL number, so only enforce uniqueness on real numbers.
        b.HasIndex(x => x.JobNumber).IsUnique().HasFilter("is_deleted = false AND job_number IS NOT NULL");

        // Indexes for your screens: calendar by date, list filtered by status/team
        b.HasIndex(x => x.ScheduledDate);
        b.HasIndex(x => x.Status);
        b.HasIndex(x => x.TeamId);
    }
}