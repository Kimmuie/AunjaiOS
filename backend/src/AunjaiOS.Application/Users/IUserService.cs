namespace AunjaiOS.Application.Users;

public interface IUserService
{
    Task<UserDto> GetMeAsync(CancellationToken ct);
    Task<IReadOnlyList<UserDto>> ListAsync(UserRole? role, CancellationToken ct);
    Task<UserDto> SetRoleAsync(Guid userId, UserRole newRole, CancellationToken ct);
}