using AunjaiOS.Application.Auth;
using AunjaiOS.Application.Customers;
using AunjaiOS.Application.Users;
using Microsoft.Extensions.DependencyInjection;

namespace AunjaiOS.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ICustomerService, CustomerService>();
        return services;
    }
}