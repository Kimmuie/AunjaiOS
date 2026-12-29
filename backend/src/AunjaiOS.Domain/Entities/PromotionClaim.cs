// PromotionClaim.cs
namespace AunjaiOS.Domain.Entities;

public class PromotionClaim : BaseEntity
{
    public Guid PromotionId { get; set; }
    public Promotion Promotion { get; set; } = null!;

    public Guid CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;

    public Guid? JobId { get; set; }
    public Job? Job { get; set; }

    public int StampsEarned { get; set; }
    public int StampsRequired { get; set; }
    public int RewardUnits { get; set; }                  // air units discounted on this job
    public decimal DiscountAmount { get; set; }
    public decimal? QualifyingSpend { get; set; }

    public Guid? ReviewedByUserId { get; set; }
    public User? ReviewedByUser { get; set; }
}