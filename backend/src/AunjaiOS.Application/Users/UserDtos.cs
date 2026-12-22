namespace AunjaiOS.Application.Users;

/// What we send to clients. Never expose the entity: it contains PasswordHash.
public record UserDto(Guid Id, string FullName, string Email, string Phone, UserRole Role, string? AvatarUrl)
{
    public static UserDto From(User u) => new(u.Id, u.FullName, u.Email, u.Phone, u.Role, u.AvatarUrl);
}

public record SetRoleRequest(UserRole Role);