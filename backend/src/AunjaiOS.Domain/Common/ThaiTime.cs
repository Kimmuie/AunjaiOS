namespace AunjaiOS.Domain.Common;

public static class ThaiTime
{
    /// The calendar date in Thailand (UTC+7, no daylight saving). The server's own clock may be in UTC.
    public static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
}
