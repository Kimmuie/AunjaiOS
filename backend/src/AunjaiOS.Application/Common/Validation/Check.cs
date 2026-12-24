using System.Text.RegularExpressions;

namespace AunjaiOS.Application.Common.Validation;

public static class Check
{
    private static readonly Regex PhonePattern = new(@"^[0-9+\-\s()]{8,20}$", RegexOptions.Compiled);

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

    public static string Phone(string? value, string field = "Phone")
    {
        var v = Required(value, 30, field);
        if (!PhonePattern.IsMatch(v))
            throw new BadRequestException($"{field} may contain only digits, spaces, +, - and parentheses (8-20 characters).");
        return v;
    }

    /// Optional link that must be http(s). Blocks "javascript:" links that would run when clicked in the UI.
    public static string? HttpUrl(string? value, int maxLength, string field)
    {
        var v = Optional(value, maxLength, field);
        if (v is not null && (!Uri.TryCreate(v, UriKind.Absolute, out var uri) ||
                              (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)))
            throw new BadRequestException($"{field} must be a valid http(s) link.");
        return v;
    }

    public static decimal InRange(decimal value, decimal min, decimal max, string field)
    {
        if (value < min || value > max)
            throw new BadRequestException($"{field} must be between {min} and {max}.");
        return value;
    }
}