// User.cs
namespace AunjaiOS.Domain.Entities;

public class User : BaseEntity
{
    public string FullName { get; set; } = string.Empty;
    public string? Nickname { get; set; }
    public string Email { get; set; } = string.Empty;
    public string? PasswordHash { get; set; }   // never the password itself
    public string Phone { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Awaiting;
    public string? AvatarUrl { get; set; }
    // Password/login fields arrive in the authentication milestone as a new migration.
}