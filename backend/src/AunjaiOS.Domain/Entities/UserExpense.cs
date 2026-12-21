// UserExpense.cs
namespace AunjaiOS.Domain.Entities;

public class UserExpense : BaseEntity
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;               // who submitted it

    public string ItemName { get; set; } = string.Empty;
    public DateOnly ExpenseDate { get; set; }
    public decimal Amount { get; set; }
    public ApprovalStatus Status { get; set; } = ApprovalStatus.Pending;

    public Guid? ApprovedByUserId { get; set; }           // who approved it
    public User? ApprovedByUser { get; set; }
}