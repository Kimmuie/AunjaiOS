namespace AunjaiOS.Application.MonthlyExpenses;

public record MonthlyExpenseInput(string Name, int PayDay, decimal Amount);
public record MonthlyExpenseDto(Guid UserId, string Name, int PayDay, decimal Amount);

public interface IMonthlyExpenseService
{
    Task<List<MonthlyExpenseDto>> ListAsync(CancellationToken ct);
    Task SaveAsync(Guid userId, List<MonthlyExpenseInput> rows, CancellationToken ct);
}

public class MonthlyExpenseService : IMonthlyExpenseService
{
    private readonly IApplicationDbContext _db;

    public MonthlyExpenseService(IApplicationDbContext db) => _db = db;

    public Task<List<MonthlyExpenseDto>> ListAsync(CancellationToken ct) =>
        _db.MonthlyExpenses.AsNoTracking()
            .OrderBy(e => e.PayDay == 0 ? 32 : e.PayDay).ThenBy(e => e.Name)
            .Select(e => new MonthlyExpenseDto(e.UserId, e.Name, e.PayDay, e.Amount))
            .ToListAsync(ct);

    /// Replaces the person's whole list, in one transaction.
    public async Task SaveAsync(Guid userId, List<MonthlyExpenseInput> rows, CancellationToken ct)
    {
        if (!await _db.Users.AnyAsync(u => u.Id == userId, ct)) throw new NotFoundException("User not found.");
        if (rows.Count > 20) throw new BadRequestException("At most 20 rows.");

        var next = rows.Select(r =>
        {
            var name = r.Name?.Trim() ?? "";
            if (name.Length is 0 or > 200) throw new BadRequestException("Name is required (200 characters at most).");
            if (r.PayDay is < 0 or > 28) throw new BadRequestException("Pay day is not valid.");
            if (r.Amount is <= 0 or > 1_000_000) throw new BadRequestException("Amount is not valid.");
            return new MonthlyExpense { UserId = userId, Name = name, PayDay = r.PayDay, Amount = r.Amount };
        }).ToList();

        var old = await _db.MonthlyExpenses.Where(e => e.UserId == userId).ToListAsync(ct);
        _db.MonthlyExpenses.RemoveRange(old);
        _db.MonthlyExpenses.AddRange(next);
        await _db.SaveChangesAsync(ct);
    }
}
