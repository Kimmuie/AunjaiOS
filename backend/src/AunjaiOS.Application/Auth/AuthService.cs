using System.Net.Mail;
using AunjaiOS.Application.Users;

namespace AunjaiOS.Application.Auth;

public class AuthService : IAuthService
{
    private const int MinPasswordLength = 8;

    private readonly IApplicationDbContext _db;
    private readonly IPasswordService _passwords;
    private readonly ITokenService _tokens;

    public AuthService(IApplicationDbContext db, IPasswordService passwords, ITokenService tokens)
    {
        _db = db;
        _passwords = passwords;
        _tokens = tokens;
    }

    public async Task<UserDto> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var fullName = request.FullName.Trim();
        var nickname = Check.Required(request.Nickname, 50, "Nickname");
        var email = request.Email.Trim().ToLowerInvariant();   // emails are stored lower-case
        var phone = request.Phone.Trim();

        if (fullName.Length == 0) throw new BadRequestException("Full name is required.");
        if (phone.Length == 0) throw new BadRequestException("Phone is required.");
        if (!MailAddress.TryCreate(email, out _)) throw new BadRequestException("Email is not valid.");
        if (request.Password.Length < MinPasswordLength)
            throw new BadRequestException($"Password must be at least {MinPasswordLength} characters.");

        if (await _db.Users.AnyAsync(u => u.Email == email || u.Phone == phone, ct))
            throw new ConflictException("An account with this email or phone already exists.");

        var user = new User
        {
            FullName = fullName,
            Nickname = nickname,
            Email = email,
            Phone = phone,
            Role = UserRole.Awaiting,                 // an admin/owner must approve before first login
            PasswordHash = _passwords.Hash(request.Password)
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);
        return UserDto.From(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);

        // Same message for "no such user" and "wrong password" so attackers can't discover which emails exist.
        if (user is null || user.PasswordHash is null || !_passwords.Verify(user.PasswordHash, request.Password))
            throw new UnauthorizedException("Invalid email or password.");

        EnsureCanSignIn(user);   // checked only AFTER the password is correct
        return await IssueTokensAsync(user, ct);
    }

    public async Task<AuthResponse> RefreshAsync(string refreshToken, CancellationToken ct)
    {
        var hash = _tokens.HashRefreshToken(refreshToken);
        var stored = await _db.RefreshTokens.Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

        if (stored is null) throw new UnauthorizedException("Invalid refresh token.");

        if (stored.RevokedAt is not null)
        {
            // A token that was already used/revoked is being presented again: possible theft.
            await RevokeAllAsync(stored.UserId, ct);
            throw new UnauthorizedException("Refresh token was already used.");
        }

        if (stored.ExpiresAt <= DateTime.UtcNow) throw new UnauthorizedException("Refresh token has expired.");

        EnsureCanSignIn(stored.User);   // role may have changed (e.g. cancelled) since login

        stored.RevokedAt = DateTime.UtcNow;   // rotation: this token is now spent
        return await IssueTokensAsync(stored.User, ct);
    }

    public async Task LogoutAsync(string refreshToken, CancellationToken ct)
    {
        var hash = _tokens.HashRefreshToken(refreshToken);
        var stored = await _db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash && t.RevokedAt == null, ct);
        if (stored is null) return;   // already logged out: nothing to do

        stored.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    private static void EnsureCanSignIn(User user)
    {
        if (user.Role == UserRole.Cancelled) throw new ForbiddenException("This account has been disabled.");
        if (user.Role == UserRole.Awaiting) throw new ForbiddenException("This account is awaiting approval.");
    }

    private async Task<AuthResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var access = _tokens.CreateAccessToken(user);
        var refresh = _tokens.CreateRefreshToken();

        _db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = refresh.Hash,        // only the hash is stored
            ExpiresAt = refresh.ExpiresAt
        });
        await _db.SaveChangesAsync(ct);

        return new AuthResponse(access.Token, access.ExpiresAt, refresh.Token, UserDto.From(user));
    }

    private async Task RevokeAllAsync(Guid userId, CancellationToken ct)
    {
        var active = await _db.RefreshTokens
            .Where(t => t.UserId == userId && t.RevokedAt == null)
            .ToListAsync(ct);
        foreach (var t in active) t.RevokedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }
}