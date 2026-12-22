using AunjaiOS.Application.Common.Interfaces;
using AunjaiOS.Domain.Enums;

namespace AunjaiOS.Api.Services;

public class CurrentUser : ICurrentUser
{
    private readonly IHttpContextAccessor _accessor;

    public CurrentUser(IHttpContextAccessor accessor) => _accessor = accessor;

    public Guid? UserId =>
        Guid.TryParse(_accessor.HttpContext?.User.FindFirst("sub")?.Value, out var id) ? id : null;

    public UserRole? Role =>
        Enum.TryParse<UserRole>(_accessor.HttpContext?.User.FindFirst("role")?.Value, out var role) ? role : null;
}