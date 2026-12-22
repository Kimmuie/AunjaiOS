using AunjaiOS.Application.Auth;
using AunjaiOS.Application.Users;
using Microsoft.Extensions.DependencyInjection;

namespace AunjaiOS.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Scoped = one instance per HTTP request (they use the per-request DbContext).
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        return services;
    }
}