namespace AunjaiOS.Application.Expenses;

public class ExpenseService : IExpenseService
{
    private const decimal MaxAmount = 1_000_000m;

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public ExpenseService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // ------------------------------------------------------------ technician side

    public async Task<ExpenseDto> SubmitAsync(ExpenseRequest r, CancellationToken ct)
    {
        var userId = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");

        var expense = new UserExpense { UserId = userId };   // Status defaults to Pending
        Fill(expense, r);

        _db.UserExpenses.Add(expense);
        await _db.SaveChangesAsync(ct);
        return await GetDtoAsync(expense.Id, ct);
    }

    public Task<PagedResult<ExpenseDto>> ListMineAsync(ExpenseQuery q, CancellationToken ct)
    {
        q.UserId = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");
        return ListAsync(q, ct);
    }

    public async Task<ExpenseDto> UpdateMineAsync(Guid id, ExpenseRequest r, CancellationToken ct)
    {
        var expense = await FindMineAsync(id, ct);
        EnsurePending(expense);

        Fill(expense, r);
        await _db.SaveChangesAsync(ct);
        return await GetDtoAsync(id, ct);
    }

    public async Task DeleteMineAsync(Guid id, CancellationToken ct)
    {
        var expense = await FindMineAsync(id, ct);
        EnsurePending(expense);

        _db.UserExpenses.Remove(expense);   // soft delete
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ admin side

    public async Task<PagedResult<ExpenseDto>> ListAsync(ExpenseQuery q, CancellationToken ct)
    {
        var query = _db.UserExpenses.AsNoTracking();

        if (q.Status is { } status) query = query.Where(e => e.Status == status);
        if (q.UserId is { } userId) query = query.Where(e => e.UserId == userId);
        if (q.From is { } fromDate) query = query.Where(e => e.ExpenseDate >= fromDate);
        if (q.To is { } toDate) query = query.Where(e => e.ExpenseDate <= toDate);

        query = query.OrderByDescending(e => e.ExpenseDate).ThenByDescending(e => e.CreatedAt).ThenBy(e => e.Id);

        return await Project(query).ToPagedAsync(q.Page, q.PageSize, ct);
    }

    public Task<ExpenseDto> ApproveAsync(Guid id, CancellationToken ct) => DecideAsync(id, ApprovalStatus.Approved, ct);
    public Task<ExpenseDto> RejectAsync(Guid id, CancellationToken ct) => DecideAsync(id, ApprovalStatus.Rejected, ct);

    private async Task<ExpenseDto> DecideAsync(Guid id, ApprovalStatus decision, CancellationToken ct)
    {
        var deciderId = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");

        var expense = await _db.UserExpenses.FirstOrDefaultAsync(e => e.Id == id, ct)
                      ?? throw new NotFoundException("Expense not found.");
        EnsurePending(expense);

        // Separation of duties: nobody approves their own expense, except the owner.
        if (expense.UserId == deciderId && _currentUser.Role != UserRole.Owner)
            throw new ForbiddenException("You cannot approve or reject your own expense.");

        expense.Status = decision;
        expense.ApprovedByUserId = deciderId;   // recorded for rejections too: it means "decided by"

        await _db.SaveChangesAsync(ct);
        return await GetDtoAsync(id, ct);
    }

    // ------------------------------------------------------------ helpers

    private static IQueryable<ExpenseDto> Project(IQueryable<UserExpense> query) =>
        query.Select(e => new ExpenseDto(
            e.Id, e.UserId, e.User.FullName, e.ItemName, e.ExpenseDate, e.Amount, e.Status,
            e.ApprovedByUserId,
            e.ApprovedByUser != null ? e.ApprovedByUser.FullName : null,
            e.CreatedAt));

    private async Task<ExpenseDto> GetDtoAsync(Guid id, CancellationToken ct) =>
        await Project(_db.UserExpenses.AsNoTracking().Where(e => e.Id == id)).FirstAsync(ct);

    private async Task<UserExpense> FindMineAsync(Guid id, CancellationToken ct)
    {
        var userId = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");

        // Looking up by id AND owner: someone else's expense is reported as "not found", not "forbidden",
        // so a technician can't even learn which ids exist.
        return await _db.UserExpenses.FirstOrDefaultAsync(e => e.Id == id && e.UserId == userId, ct)
               ?? throw new NotFoundException("Expense not found.");
    }

    private static void EnsurePending(UserExpense e)
    {
        if (e.Status != ApprovalStatus.Pending)
            throw new ConflictException("This expense has already been approved or rejected.");
    }

    private static void Fill(UserExpense e, ExpenseRequest r)
    {
        var amount = Math.Round(r.Amount, 2);
        if (amount <= 0 || amount > MaxAmount)
            throw new BadRequestException($"Amount must be greater than 0 and at most {MaxAmount:N0}.");

        // +1 day tolerance: Thailand is ahead of UTC, so "today" locally can be tomorrow in UTC.
        if (r.ExpenseDate > DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1))
            throw new BadRequestException("Expense date cannot be in the future.");

        e.ItemName = Check.Required(r.ItemName, 200, "Item name");
        e.ExpenseDate = r.ExpenseDate;
        e.Amount = amount;
    }
}