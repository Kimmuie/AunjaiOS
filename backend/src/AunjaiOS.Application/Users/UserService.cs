namespace AunjaiOS.Application.Users;

public class UserService : IUserService
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public UserService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<UserDto> GetMeAsync(CancellationToken ct)
    {
        var id = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id, ct)
                   ?? throw new NotFoundException("User not found.");
        return UserDto.From(user);
    }

    public async Task<IReadOnlyList<UserDto>> ListAsync(UserRole? role, CancellationToken ct)
    {
        var query = _db.Users.AsNoTracking();
        if (role is not null)
        {
            var wanted = role.Value;
            query = query.Where(u => u.Role == wanted);
        }

        var users = await query.OrderBy(u => u.FullName).ToListAsync(ct);
        return users.Select(UserDto.From).ToList();
    }

    public async Task<UserDto> SetRoleAsync(Guid userId, UserRole newRole, CancellationToken ct)
    {
        var caller = _currentUser.Role ?? throw new UnauthorizedException("Not signed in.");

        if (_currentUser.UserId == userId)
            throw new ForbiddenException("You cannot change your own role.");   // prevents lock-out and self-promotion

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw new NotFoundException("User not found.");

        // Permission rule beyond "is an admin": touching admin/owner roles needs an owner.
        var touchesPrivilegedRole =
            newRole is UserRole.Admin or UserRole.Owner ||
            user.Role is UserRole.Admin or UserRole.Owner;

        if (touchesPrivilegedRole && caller != UserRole.Owner)
            throw new ForbiddenException("Only an owner can grant or change admin/owner roles.");

        user.Role = newRole;

        if (newRole == UserRole.Cancelled)   // end the user's sessions
        {
            var tokens = await _db.RefreshTokens
                .Where(t => t.UserId == user.Id && t.RevokedAt == null)
                .ToListAsync(ct);
            foreach (var t in tokens) t.RevokedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return UserDto.From(user);
    }
}