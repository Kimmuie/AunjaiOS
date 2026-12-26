namespace AunjaiOS.Application.Users;

/// What we send to clients. Never expose the entity: it contains PasswordHash.
public record UserDto(Guid Id, string FullName, string Email, string Phone, UserRole Role, string? AvatarUrl, string? Nickname)
{
    public static UserDto From(User u) => new(u.Id, u.FullName, u.Email, u.Phone, u.Role, u.AvatarUrl, u.Nickname);
}

public record SetRoleRequest(UserRole Role);
public record UpdateUserRequest(string FullName, string Email, string Phone, string? AvatarUrl);   // admin edits someone
public record UpdateProfileRequest(string FullName, string Phone, string? AvatarUrl, string? Nickname = null);              // I edit myself
public record ChangePasswordRequest(string CurrentPassword, string NewPassword);

public enum UserSort { NameAsc, NameDesc, Newest }

public class UserQuery : PagedQuery
{
    public string? Search { get; set; }        // name, email or phone
    public UserRole? Role { get; set; }
    public UserSort Sort { get; set; } = UserSort.NameAsc;
}