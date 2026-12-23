namespace AunjaiOS.Application.Common.Validation;

public static class Check
{
    /// Trimmed, non-empty, within the length limit. Otherwise throws a 400.
    public static string Required(string? value, int maxLength, string field)
    {
        var v = value?.Trim();
        if (string.IsNullOrEmpty(v)) throw new BadRequestException($"{field} is required.");
        if (v.Length > maxLength) throw new BadRequestException($"{field} must be at most {maxLength} characters.");
        return v;
    }

    /// Empty becomes null; otherwise trimmed and length-checked.
    public static string? Optional(string? value, int maxLength, string field)
    {
        var v = value?.Trim();
        if (string.IsNullOrEmpty(v)) return null;
        if (v.Length > maxLength) throw new BadRequestException($"{field} must be at most {maxLength} characters.");
        return v;
    }
}