using Microsoft.Extensions.DependencyInjection;

namespace AunjaiOS.Application;

public static class DependencyInjection
{
    // "this IServiceCollection" makes this an extension method, so we can
    // write builder.Services.AddApplication() in Program.cs.
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        // Later: register use-case services, validators, AutoMapper, etc.
        return services; // returning it allows chaining calls
    }
}