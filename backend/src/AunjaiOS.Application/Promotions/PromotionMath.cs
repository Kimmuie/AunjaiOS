namespace AunjaiOS.Application.Promotions;

/// One air unit on a job. A row with Qty 3 is three units.
public record PromoUnit(ServiceTierType Type, decimal Price);

public record PromoRule(PromotionType Type, int Goal, decimal MaxDiscount,
    IReadOnlyCollection<ServiceTierType> Condition, IReadOnlyCollection<ServiceTierType> Discounted);

/// RewardUnits = units that got the discount. Off = money taken from each unit, in the same order as the units.
public record PromoResult(int StampsEarned, int RewardUnits, decimal Discount, IReadOnlyList<decimal> Off);

/// The promotion rules, with no database, so they are easy to check.
public static class PromotionMath
{
    /// A unit's Price is what is still left to pay after earlier promotions, so discounts never exceed it.
    public static PromoResult Apply(PromoRule rule, IReadOnlyList<PromoUnit> units, int balance)
    {
        var off = new decimal[units.Count];
        var earned = 0;
        var rewards = 0;

        // สิทธิพิเศษ: the job needs a condition service, then every matching unit shares one ceiling.
        if (rule.Type != PromotionType.StampCard)
        {
            var left = units.Any(u => rule.Condition.Contains(u.Type)) ? rule.MaxDiscount : 0;
            for (var i = 0; i < units.Count && left > 0; i++)
            {
                if (units[i].Price <= 0 || !rule.Discounted.Contains(units[i].Type)) continue;
                off[i] = Math.Min(left, units[i].Price);
                left -= off[i];
                rewards++;
            }
            return new(0, rewards, off.Sum(), off);
        }

        // บัตรสะสม: collect Goal paid units, the next one is discounted, then the card restarts.
        for (var i = 0; i < units.Count; i++)
        {
            var unit = units[i];
            if (balance >= rule.Goal && unit.Price > 0 && rule.Discounted.Contains(unit.Type))
            {
                balance -= rule.Goal;
                rewards++;
                off[i] = Math.Min(rule.MaxDiscount, unit.Price);   // the ceiling is per reward
            }
            else if (rule.Condition.Contains(unit.Type))
            {
                balance++;
                earned++;
            }
        }
        return new(earned, rewards, off.Sum(), off);
    }
}