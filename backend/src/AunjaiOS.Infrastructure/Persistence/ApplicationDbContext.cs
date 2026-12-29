using System.Linq.Expressions;
using AunjaiOS.Application.Common.Interfaces;
using AunjaiOS.Domain.Common;
using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace AunjaiOS.Infrastructure.Persistence;

public class ApplicationDbContext : DbContext, IApplicationDbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<UserExpense> UserExpenses => Set<UserExpense>();
    public DbSet<EquipmentItem> EquipmentItems => Set<EquipmentItem>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<TeamMember> TeamMembers => Set<TeamMember>();
    public DbSet<TeamEquipmentStatus> TeamEquipmentStatuses => Set<TeamEquipmentStatus>();

    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<CustomerPlace> CustomerPlaces => Set<CustomerPlace>();
    public DbSet<Promotion> Promotions => Set<Promotion>();
    public DbSet<PromotionClaim> PromotionClaims => Set<PromotionClaim>();

    public DbSet<Service> Services => Set<Service>();
    public DbSet<ServiceTier> ServiceTiers => Set<ServiceTier>();
    public DbSet<Job> Jobs => Set<Job>();
    public DbSet<JobItem> JobItems => Set<JobItem>();
    public DbSet<JobCostAdjustment> JobCostAdjustments => Set<JobCostAdjustment>();
    public DbSet<BusinessProfile> BusinessProfiles => Set<BusinessProfile>();
    public DbSet<NotePreset> NotePresets => Set<NotePreset>();
    public DbSet<JobNote> JobNotes => Set<JobNote>();
    public DbSet<CommissionRun> CommissionRuns => Set<CommissionRun>();
    public DbSet<CommissionLine> CommissionLines => Set<CommissionLine>();
    public DbSet<LedgerCategory> LedgerCategories => Set<LedgerCategory>();
    public DbSet<LedgerItem> LedgerItems => Set<LedgerItem>();
    public DbSet<LedgerEntry> LedgerEntries => Set<LedgerEntry>();
    public DbSet<MonthlyExpense> MonthlyExpenses => Set<MonthlyExpense>();
    public DbSet<MonthlyPayment> MonthlyPayments => Set<MonthlyPayment>();
    public DbSet<TeamExtra> TeamExtras => Set<TeamExtra>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

    // Defaults for the WHOLE model. Specific properties can still override these.
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<string>().HaveMaxLength(200);
        configurationBuilder.Properties<decimal>().HavePrecision(12, 2);   // money: numeric(12,2)
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasSequence<long>("customer_code_seq");
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

        ApplyEnumsAsStrings(modelBuilder);
        ApplySoftDeleteFilter(modelBuilder);
    }

    // Every enum property in every entity is stored as text ("Admin", not 4).
    // Readable in the database, and safe if you reorder enum values later.
    private static void ApplyEnumsAsStrings(ModelBuilder modelBuilder)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        foreach (var property in entityType.GetProperties())
        {
            var type = Nullable.GetUnderlyingType(property.ClrType) ?? property.ClrType;
            if (!type.IsEnum) continue;

            var converterType = typeof(EnumToStringConverter<>).MakeGenericType(type);
            property.SetValueConverter((ValueConverter)Activator.CreateInstance(converterType)!);
            property.SetMaxLength(30);
        }
    }

    // Hides rows where IsDeleted = true from every query, for every BaseEntity.
    private static void ApplySoftDeleteFilter(ModelBuilder modelBuilder)
    {
        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (!typeof(BaseEntity).IsAssignableFrom(entityType.ClrType)) continue;
            modelBuilder.Entity(entityType.ClrType).Property(nameof(BaseEntity.Id)).ValueGeneratedNever();
            var parameter = Expression.Parameter(entityType.ClrType, "e");
            var isDeleted = Expression.Property(parameter, nameof(BaseEntity.IsDeleted));
            var filter = Expression.Lambda(Expression.Equal(isDeleted, Expression.Constant(false)), parameter);

            modelBuilder.Entity(entityType.ClrType).HasQueryFilter(filter);
        }
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;

        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Entity.CreatedAt = now;
                    break;
                case EntityState.Modified:
                    entry.Entity.UpdatedAt = now;
                    break;
                case EntityState.Deleted:                 // turn real deletes into soft deletes
                    entry.State = EntityState.Modified;
                    entry.Entity.IsDeleted = true;
                    entry.Entity.UpdatedAt = now;
                    break;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}