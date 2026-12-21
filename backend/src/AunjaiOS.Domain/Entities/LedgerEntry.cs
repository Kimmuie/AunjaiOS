// LedgerEntry.cs
namespace AunjaiOS.Domain.Entities;

public class LedgerEntry : BaseEntity
{
    public DateTime OccurredAt { get; set; }              // always UTC (PostgreSQL requires it)
    public DateOnly EntryDate { get; set; }

    public Guid LedgerItemId { get; set; }
    public LedgerItem LedgerItem { get; set; } = null!;

    public Guid LedgerCategoryId { get; set; }
    public LedgerCategory LedgerCategory { get; set; } = null!;

    public string? Note { get; set; }
    public decimal Amount { get; set; }

    // Optional links: what caused this entry
    public Guid? JobId { get; set; }
    public Job? Job { get; set; }
    public Guid? UserExpenseId { get; set; }
    public UserExpense? UserExpense { get; set; }
    public Guid? CommissionLineId { get; set; }
    public CommissionLine? CommissionLine { get; set; }
}