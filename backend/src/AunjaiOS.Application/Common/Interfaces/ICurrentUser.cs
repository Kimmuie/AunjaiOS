namespace AunjaiOS.Application.Common.Interfaces;

/// "Who is making this request?" Implemented in the Api layer, because only it knows about HTTP.
public interface ICurrentUser
{
    Guid? UserId { get; }
    UserRole? Role { get; }
}