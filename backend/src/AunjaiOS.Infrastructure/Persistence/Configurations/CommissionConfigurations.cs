using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AunjaiOS.Infrastructure.Persistence.Configurations;

// The unique indexes stop money being paid twice, even if อนุมัติ is pressed on two devices at once.
public class CommissionRunConfiguration : IEntityTypeConfiguration<CommissionRun>
{
    public void Configure(EntityTypeBuilder<CommissionRun> b)
    {
        b.HasIndex(x => x.JobId).IsUnique().HasFilter("is_deleted = false");
        b.HasIndex(x => x.PeriodStart);
    }
}

public class JobCrewConfiguration : IEntityTypeConfiguration<Job>
{
    public void Configure(EntityTypeBuilder<Job> b) => b.Property(x => x.CompletionCrew).HasColumnType("jsonb");
}

public class MonthlyPaymentConfiguration : IEntityTypeConfiguration<MonthlyPayment>
{
    public void Configure(EntityTypeBuilder<MonthlyPayment> b) =>
        b.HasIndex(x => new { x.DueDate, x.UserId, x.Name }).IsUnique().HasFilter("is_deleted = false");
}

public class TeamExtraConfiguration : IEntityTypeConfiguration<TeamExtra>
{
    public void Configure(EntityTypeBuilder<TeamExtra> b)
    {
        b.Property(x => x.UserIds).HasColumnType("jsonb");
        b.HasIndex(x => new { x.Date, x.TeamId }).IsUnique().HasFilter("is_deleted = false");
    }
}