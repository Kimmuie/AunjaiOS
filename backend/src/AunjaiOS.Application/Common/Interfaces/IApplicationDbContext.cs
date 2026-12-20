using AunjaiOS.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace AunjaiOS.Application.Common.Interfaces;

/// What the application needs from "a database". Use cases depend on THIS,
/// never on the concrete PostgreSQL class in Infrastructure.
public interface IApplicationDbContext
{
    DbSet<Customer> Customers { get; }
    DbSet<CustomerAddress> CustomerAddresses { get; }
    DbSet<Team> Teams { get; }
    DbSet<Technician> Technicians { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}