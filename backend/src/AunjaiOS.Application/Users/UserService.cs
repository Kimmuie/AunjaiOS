using System.Net.Mail;

namespace AunjaiOS.Application.Users;

public class UserService : IUserService
{
    private const int MinPasswordLength = 8;

    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;
    private readonly IPasswordService _passwords;

    public UserService(IApplicationDbContext db, ICurrentUser currentUser, IPasswordService passwords)
    {
        _db = db;
        _currentUser = currentUser;
        _passwords = passwords;
    }

    // ------------------------------------------------------------ my account

    public async Task<UserDto> GetMeAsync(CancellationToken ct)
    {
        var id = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");
        return await GetAsync(id, ct);
    }

    public async Task<UserDto> UpdateMeAsync(UpdateProfileRequest r, CancellationToken ct)
    {
        var id = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                   ?? throw new NotFoundException("User not found.");

        // null = leave as it is. The owner's nickname is locked.
        if (r.Nickname is not null && r.Nickname.Trim() != (user.Nickname ?? ""))
        {
            if (user.Role == UserRole.Owner) throw new ForbiddenException("The owner cannot edit the nickname.");
            user.Nickname = Check.Required(r.Nickname, 50, "Nickname");
        }

        await ApplyProfileAsync(user, r.FullName, r.Phone, r.AvatarUrl, ct);
        await _db.SaveChangesAsync(ct);
        return UserDto.From(user);
    }

    public async Task ChangePasswordAsync(ChangePasswordRequest r, CancellationToken ct)
    {
        var id = _currentUser.UserId ?? throw new UnauthorizedException("Not signed in.");
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                   ?? throw new NotFoundException("User not found.");

        // 400, not 401: a wrong "current password" is a bad request, not an expired session.
        if (user.PasswordHash is null || !_passwords.Verify(user.PasswordHash, r.CurrentPassword))
            throw new BadRequestException("Current password is incorrect.");
        if (r.NewPassword.Length < MinPasswordLength)
            throw new BadRequestException($"Password must be at least {MinPasswordLength} characters.");
        if (r.NewPassword == r.CurrentPassword)
            throw new BadRequestException("The new password must be different from the current one.");

        user.PasswordHash = _passwords.Hash(r.NewPassword);

        // Sign out every device: stolen sessions stop working once the password changes.
        var tokens = await _db.RefreshTokens.Where(t => t.UserId == id && t.RevokedAt == null).ToListAsync(ct);
        foreach (var t in tokens) t.RevokedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ admin: technician list

    public async Task<UserDto> GetAsync(Guid id, CancellationToken ct)
    {
        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id, ct)
                   ?? throw new NotFoundException("User not found.");
        return UserDto.From(user);
    }

    public async Task<PagedResult<UserDto>> ListAsync(UserQuery q, CancellationToken ct)
    {
        var query = _db.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var term = q.Search.Trim().ToLower();
            query = query.Where(u => u.FullName.ToLower().Contains(term) ||
                                     u.Email.Contains(term) ||           // emails are stored lower-case
                                     u.Phone.Contains(term));
        }

        if (q.Role is not null)
        {
            var role = q.Role.Value;
            query = query.Where(u => u.Role == role);
        }

        query = q.Sort switch
        {
            UserSort.NameDesc => query.OrderByDescending(u => u.FullName).ThenBy(u => u.Id),
            UserSort.Newest   => query.OrderByDescending(u => u.CreatedAt).ThenBy(u => u.Id),
            _                 => query.OrderBy(u => u.FullName).ThenBy(u => u.Id)
        };

        return await query
            .Select(u => new UserDto(u.Id, u.FullName, u.Email, u.Phone, u.Role, u.AvatarUrl, u.Nickname))
            .ToPagedAsync(q.Page, q.PageSize, ct);
    }

    public async Task<UserDto> UpdateUserAsync(Guid id, UpdateUserRequest r, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id, ct)
                   ?? throw new NotFoundException("User not found.");

        if ((user.Role is UserRole.Admin or UserRole.Owner) && _currentUser.Role != UserRole.Owner)
            throw new ForbiddenException("Only an owner can edit admin/owner accounts.");

        var email = Check.Required(r.Email, 200, "Email").ToLowerInvariant();
        if (!MailAddress.TryCreate(email, out _)) throw new BadRequestException("Email is not valid.");
        if (await _db.Users.AnyAsync(u => u.Email == email && u.Id != id, ct))
            throw new ConflictException("Another account already uses this email.");

        await ApplyProfileAsync(user, r.FullName, r.Phone, r.AvatarUrl, ct);
        user.Email = email;

        await _db.SaveChangesAsync(ct);
        return UserDto.From(user);
    }

    public async Task<UserDto> SetRoleAsync(Guid userId, UserRole newRole, CancellationToken ct)
    {
        var caller = _currentUser.Role ?? throw new UnauthorizedException("Not signed in.");

        if (_currentUser.UserId == userId)
            throw new ForbiddenException("You cannot change your own role.");

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
                   ?? throw new NotFoundException("User not found.");

        var touchesPrivilegedRole =
            newRole is UserRole.Admin or UserRole.Owner ||
            user.Role is UserRole.Admin or UserRole.Owner;

        if (touchesPrivilegedRole && caller != UserRole.Owner)
            throw new ForbiddenException("Only an owner can grant or change admin/owner roles.");

        user.Role = newRole;

        if (newRole == UserRole.Cancelled)
        {
            var tokens = await _db.RefreshTokens
                .Where(t => t.UserId == user.Id && t.RevokedAt == null)
                .ToListAsync(ct);
            foreach (var t in tokens) t.RevokedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(ct);
        return UserDto.From(user);
    }

    // ------------------------------------------------------------ helpers

    private async Task ApplyProfileAsync(User user, string? fullName, string? phone, string? avatarUrl, CancellationToken ct)
    {
        var name = Check.Required(fullName, 200, "Full name");
        var cleanPhone = Check.Phone(phone);
        var avatar = avatarUrl is { Length: <= 500 } && avatarUrl.StartsWith("/api/avatars/")
            ? avatarUrl
            : Check.HttpUrl(avatarUrl, 500, "Avatar URL");

        if (await _db.Users.AnyAsync(u => u.Phone == cleanPhone && u.Id != user.Id, ct))
            throw new ConflictException("Another account already uses this phone number.");

        user.FullName = name;
        user.Phone = cleanPhone;
        user.AvatarUrl = avatar;
    }
}