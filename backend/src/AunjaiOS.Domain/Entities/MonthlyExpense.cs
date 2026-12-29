using AunjaiOS.Domain.Common;

namespace AunjaiOS.Domain.Entities;

/// A payment due every month to one person, such as half of a salary.
public class MonthlyExpense : BaseEntity
{
    public Guid UserId { get; set; }
    public string Name { get; set; } = "";
    public int PayDay { get; set; }   // 1-28, or 0 = last day of the month
    public decimal Amount { get; set; }
    
}
