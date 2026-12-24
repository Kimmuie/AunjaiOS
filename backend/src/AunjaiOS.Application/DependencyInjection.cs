using AunjaiOS.Application.Auth;
using AunjaiOS.Application.Customers;
using AunjaiOS.Application.Equipment;
using AunjaiOS.Application.Expenses;
using AunjaiOS.Application.Teams;
using AunjaiOS.Application.Users;
using Microsoft.Extensions.DependencyInjection;
using AunjaiOS.Application.Catalog;
using AunjaiOS.Application.LedgerSettings;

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
        return services;
    }
}