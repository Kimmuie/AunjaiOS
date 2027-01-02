using System.Text.Json.Serialization;
using AunjaiOS.Api.Extensions;
using AunjaiOS.Api.Middleware;
using AunjaiOS.Api.Services;
using AunjaiOS.Application;
using AunjaiOS.Application.Common.Interfaces;
using AunjaiOS.Infrastructure;
using AunjaiOS.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);
builder.Services.AddJwtAuthentication(builder.Configuration);

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, CurrentUser>();

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));   // "role": "Technician"

builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddProblemDetails();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
    var passwords = scope.ServiceProvider.GetRequiredService<IPasswordService>();

    // Only the hosted server turns this on. On your PC you still run "dotnet ef database update".
    if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
        await db.Database.MigrateAsync();

    // Safe on every start: it only adds what is missing.
    await DbSeeder.SeedAsync(db, passwords, app.Configuration);
}

if (!app.Environment.IsDevelopment())
    app.UseHttpsRedirection();

app.UseExceptionHandler();
app.UseAuthentication();   // 1) who are you?  (reads the token)
app.UseAuthorization();    // 2) are you allowed?  (checks policies)
app.MapControllers();

app.Run();