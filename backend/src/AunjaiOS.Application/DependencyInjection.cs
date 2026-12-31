using AunjaiOS.Application.Auth;
using AunjaiOS.Application.Customers;
using AunjaiOS.Application.Equipment;
using AunjaiOS.Application.Expenses;
using AunjaiOS.Application.Teams;
using AunjaiOS.Application.Users;
using Microsoft.Extensions.DependencyInjection;
using AunjaiOS.Application.Catalog;
using AunjaiOS.Application.LedgerSettings;
using AunjaiOS.Application.Jobs; 
using AunjaiOS.Application.Documents;
using AunjaiOS.Application.MonthlyExpenses;
using AunjaiOS.Application.Commissions;    
using AunjaiOS.Application.Promotions;
using AunjaiOS.Application.Finance;
namespace AunjaiOS.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<IEquipmentService, EquipmentService>();
        services.AddScoped<ITeamService, TeamService>();
        services.AddScoped<IExpenseService, ExpenseService>();
        services.AddScoped<ICatalogService, CatalogService>();
        services.AddScoped<ILedgerSettingsService, LedgerSettingsService>();
        services.AddScoped<IJobService, JobService>();
        services.AddScoped<IPromotionService, PromotionService>();
        services.AddScoped<IJobAlertService, JobAlertService>();
        services.AddScoped<IDocumentService, DocumentService>();
        services.AddScoped<IMonthlyExpenseService, MonthlyExpenseService>();
        services.AddScoped<ICommissionService, CommissionService>();
        services.AddScoped<IFinanceService, FinanceService>();
        services.AddScoped<IMyTeamService, MyTeamService>();
        return services;
    }
}