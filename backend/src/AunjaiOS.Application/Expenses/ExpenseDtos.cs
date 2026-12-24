namespace AunjaiOS.Application.Expenses;

public record ExpenseDto(Guid Id, Guid UserId, string UserName, string ItemName, DateOnly ExpenseDate,
                         decimal Amount, ApprovalStatus Status, Guid? ApprovedByUserId, string? ApprovedByName,
                         DateTime CreatedAt);

public record ExpenseRequest(string ItemName, DateOnly ExpenseDate, decimal Amount);

public class ExpenseQuery : PagedQuery
{
    public ApprovalStatus? Status { get; set; }
    public Guid? UserId { get; set; }          // ignored on "mine": it is always the caller
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
}