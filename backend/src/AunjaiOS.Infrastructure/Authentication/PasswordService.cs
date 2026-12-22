using AunjaiOS.Application.Common.Interfaces;
using Microsoft.AspNetCore.Identity;

namespace AunjaiOS.Infrastructure.Authentication;

public class PasswordService : IPasswordService
{
    // Identity's hasher wants a "user" object, but the default algorithm ignores it.
    private static readonly object NoUser = new();
    private readonly PasswordHasher<object> _hasher = new();

    public string Hash(string password) => _hasher.HashPassword(NoUser, password);

    public bool Verify(string hash, string password) =>
        _hasher.VerifyHashedPassword(NoUser, hash, password) != PasswordVerificationResult.Failed;
}