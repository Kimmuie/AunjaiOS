using AunjaiOS.Application.Users;

namespace AunjaiOS.Application.Auth;

public record RegisterRequest(string FullName, string Email, string Phone, string Password, string Nickname);
public record LoginRequest(string Email, string Password);
public record RefreshTokenRequest(string RefreshToken);
public record AuthResponse(string AccessToken, DateTime AccessTokenExpiresAt, string RefreshToken, UserDto User);