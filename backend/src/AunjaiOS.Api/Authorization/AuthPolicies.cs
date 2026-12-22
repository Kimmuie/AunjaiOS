namespace AunjaiOS.Api.Authorization;

/// Named permission rules. Use them as [Authorize(Policy = AuthPolicies.AdminOrOwner)].
public static class AuthPolicies
{
    public const string AdminOrOwner = nameof(AdminOrOwner);
    public const string OwnerOnly = nameof(OwnerOnly);
    public const string TechnicianUp = nameof(TechnicianUp);   // technician, admin, owner
}