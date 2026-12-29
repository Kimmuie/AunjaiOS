namespace AunjaiOS.Application.Commissions;

/// The money rules, in one place and free of the database.
public static class CommissionMath
{
    /// Commission earned by one booked item: a percentage of its price, or a fixed amount per unit.
    public static decimal ForItem(CommissionType type, decimal value, decimal lineTotal, int qty) =>
        Round(type == CommissionType.Percent ? lineTotal * value / 100m : value * qty);

    /// Each person's share of a day, in percent, from what they earned on its jobs. The extra amount is split
    /// the same way. If the jobs earned nothing, those who were at work share equally.
    public static decimal[] DayShares(IReadOnlyList<(decimal Earned, bool Worked)> people)
    {
        var total = people.Sum(p => p.Earned);
        if (total > 0) return people.Select(p => p.Earned * 100m / total).ToArray();
        var workers = people.Count(p => p.Worked);
        return people.Select(p => p.Worked ? 100m / workers : 0m).ToArray();
    }

    /// Splits an amount by weight. The parts always add up to the amount exactly:
    /// the member with the largest weight takes the leftover satang.
    public static decimal[] Split(decimal amount, IReadOnlyList<decimal> weights)
    {
        var parts = new decimal[weights.Count];
        var sum = weights.Sum();
        if (sum <= 0) return parts;

        var largest = 0;
        for (var i = 1; i < weights.Count; i++)
            if (weights[i] > weights[largest]) largest = i;

        for (var i = 0; i < weights.Count; i++)
            if (i != largest) parts[i] = Round(amount * weights[i] / sum);
        parts[largest] = amount - parts.Sum();
        return parts;
    }

    private static decimal Round(decimal value) => Math.Round(value, 2, MidpointRounding.AwayFromZero);
}