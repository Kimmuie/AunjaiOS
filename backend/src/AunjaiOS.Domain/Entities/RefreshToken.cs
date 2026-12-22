namespace AunjaiOS.Domain.Entities;

public class RefreshToken : BaseEntity
{
    public Guid UserId { get; set; }
    public User User { get; set; } = null!;

    public string TokenHash { get; set; } = string.Empty;   // SHA-256 of the real token
    public DateTime ExpiresAt { get; set; }                  // UTC
    public DateTime? RevokedAt { get; set; }                 // UTC; set when used, logged out, or compromised
}