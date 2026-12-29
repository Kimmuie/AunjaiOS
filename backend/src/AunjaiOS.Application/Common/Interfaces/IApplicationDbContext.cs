using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace AunjaiOS.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    // People & teams
    DbSet<User> Users { get; }
    DbSet<UserExpense> UserExpenses { get; }
    DbSet<EquipmentItem> EquipmentItems { get; }
    DbSet<Team> Teams { get; }
    DbSet<TeamMember> TeamMembers { get; }
    DbSet<TeamEquipmentStatus> TeamEquipmentStatuses { get; }

    // Customers & promotions
    DbSet<Customer> Customers { get; }
    DbSet<CustomerPlace> CustomerPlaces { get; }
    DbSet<Promotion> Promotions { get; }
    DbSet<PromotionClaim> PromotionClaims { get; }

    // Catalog & jobs
    DbSet<Service> Services { get; }
    DbSet<ServiceTier> ServiceTiers { get; }
    DbSet<Job> Jobs { get; }
    DbSet<JobItem> JobItems { get; }
    DbSet<JobCostAdjustment> JobCostAdjustments { get; }
    DbSet<BusinessProfile> BusinessProfiles { get; }
    DbSet<NotePreset> NotePresets { get; }
    DbSet<JobNote> JobNotes { get; }
    // Commissions & ledger
    DbSet<CommissionRun> CommissionRuns { get; }
    DbSet<CommissionLine> CommissionLines { get; }
    DbSet<LedgerCategory> LedgerCategories { get; }
    DbSet<LedgerItem> LedgerItems { get; }
    DbSet<LedgerEntry> LedgerEntries { get; }
    DbSet<MonthlyExpense> MonthlyExpenses { get; }
    DbSet<MonthlyPayment> MonthlyPayments { get; }
    DbSet<TeamExtra> TeamExtras { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}