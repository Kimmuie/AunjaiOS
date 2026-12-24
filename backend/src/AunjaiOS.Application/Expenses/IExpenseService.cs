namespace AunjaiOS.Application.Expenses;

public interface IExpenseService
{
    // For any technician (their own expenses)
    Task<ExpenseDto> SubmitAsync(ExpenseRequest request, CancellationToken ct);
    Task<PagedResult<ExpenseDto>> ListMineAsync(ExpenseQuery query, CancellationToken ct);
    Task<ExpenseDto> UpdateMineAsync(Guid id, ExpenseRequest request, CancellationToken ct);
    Task DeleteMineAsync(Guid id, CancellationToken ct);

    // For admin / owner
    Task<PagedResult<ExpenseDto>> ListAsync(ExpenseQuery query, CancellationToken ct);
    Task<ExpenseDto> ApproveAsync(Guid id, CancellationToken ct);
    Task<ExpenseDto> RejectAsync(Guid id, CancellationToken ct);
}