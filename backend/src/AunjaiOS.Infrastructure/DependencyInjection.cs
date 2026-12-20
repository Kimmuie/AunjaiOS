using Microsoft.Extensions.DependencyInjection;

namespace AunjaiOS.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        // Later: AddDbContext (PostgreSQL), repositories, JWT token service...
        return services;
    }
}