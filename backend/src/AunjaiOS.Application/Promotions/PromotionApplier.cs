namespace AunjaiOS.Application.Promotions;

/// What each promotion does to one job. Discounts stack.
public record PromoOutcome(Promotion Promotion, PromoResult Result);

public static class PromotionApplier
{
    /// Stamps follow the phone number, because one person can have several customer records.
    public static string Digits(string phone) => new(phone.Where(char.IsDigit).ToArray());

    /// cap = the job's price before promotions, so the total never goes below zero.
    public static async Task<List<PromoOutcome>> EvaluateAsync(
        IApplicationDbContext db, string phone, DateOnly date, Guid? jobId,
        IReadOnlyList<PromoUnit> units, decimal cap, CancellationToken ct)
    {
        var mine = await db.PromotionClaims.AsNoTracking().Where(c => c.JobId == jobId && jobId != null).ToListAsync(ct);
        var kept = mine.Select(c => c.PromotionId).ToList();   // a switched-off promotion stays on jobs that have it

        var promotions = await db.Promotions.AsNoTracking()
            .Where(p => p.StartDate <= date && p.EndDate >= date && (p.IsActive || kept.Contains(p.Id)))
            .OrderBy(p => p.CreatedAt)
            .ToListAsync(ct);
        if (promotions.Count == 0) return [];

        var digits = Digits(phone);
        var customers = await db.Customers.AsNoTracking().ToListAsync(ct);
        var ids = customers.Where(c => digits.Length > 0 && Digits(c.ContactPhone) == digits).Select(c => c.Id).ToList();

        var claims = await db.PromotionClaims.AsNoTracking()
            .Where(c => ids.Contains(c.CustomerId) && c.JobId != null && c.JobId != jobId)
            .ToListAsync(ct);
        var jobIds = claims.Select(c => c.JobId!.Value).ToList();
        var jobs = (await db.Jobs.AsNoTracking().Where(j => jobIds.Contains(j.Id)).ToListAsync(ct))
            .ToDictionary(j => j.Id);   // deleted jobs are left out, so their stamps disappear

        // Completed jobs earn and spend stamps. Booked jobs only hold the reward they already got.
        int Balance(Guid promotionId) => Math.Max(0, claims.Where(c => c.PromotionId == promotionId).Sum(c =>
        {
            if (!jobs.TryGetValue(c.JobId!.Value, out var job)) return 0;
            var net = c.StampsEarned - c.StampsRequired * c.RewardUnits;
            if (job.Status == JobStatus.Completed) return net;
            return job.DraftStatus == DraftStatus.Finalized ? Math.Min(0, net) : 0;
        }));

        // Oldest promotion first. Each one only sees what the earlier ones left to pay.
        var left = units.ToList();
        var room = Math.Max(0, cap);
        var outcomes = new List<PromoOutcome>();
        foreach (var promotion in promotions)
        {
            var result = PromotionMath.Apply(PromotionService.RuleOf(promotion), left, Balance(promotion.Id));
            for (var i = 0; i < left.Count; i++) left[i] = left[i] with { Price = left[i].Price - result.Off[i] };

            var discount = Math.Min(result.Discount, room);
            room -= discount;
            if (result.StampsEarned > 0 || result.RewardUnits > 0) outcomes.Add(new(promotion, result with { Discount = discount }));
        }
        return outcomes;
    }
}