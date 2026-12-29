namespace AunjaiOS.Domain.Entities;

/// One monthly expense on one date: an edited amount, and later the record that it was paid. Name and amount are copied,
/// so editing an employee's monthly list later does not change what was paid.
public class MonthlyPayment : BaseEntity
{
    public Guid UserId { get; set; }
    public string Name { get; set; } = "";
    public DateOnly DueDate { get; set; }
    public decimal Amount { get; set; }
    public Guid? ApprovedByUserId { get; set; }
    public DateTime? ApprovedAt { get; set; }             // UTC. null = amount edited, not paid yet
}