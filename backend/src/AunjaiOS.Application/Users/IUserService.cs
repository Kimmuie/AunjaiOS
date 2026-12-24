namespace AunjaiOS.Application.Users;

public interface IUserService
{
    Task<UserDto> GetMeAsync(CancellationToken ct);
    Task<UserDto> UpdateMeAsync(UpdateProfileRequest request, CancellationToken ct);
    Task ChangePasswordAsync(ChangePasswordRequest request, CancellationToken ct);

    Task<PagedResult<UserDto>> ListAsync(UserQuery query, CancellationToken ct);
    Task<UserDto> GetAsync(Guid id, CancellationToken ct);
    Task<UserDto> UpdateUserAsync(Guid id, UpdateUserRequest request, CancellationToken ct);
    Task<UserDto> SetRoleAsync(Guid userId, UserRole newRole, CancellationToken ct);
    //  From GPT
    // Task DeleteTechnicianAsync(Guid userId, CancellationToken ct);
}