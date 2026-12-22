using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Users;
using AunjaiOS.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]   // applies to every action in this controller
public class UsersController : ControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users) => _users = users;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<UserDto>>> List([FromQuery] UserRole? role, CancellationToken ct) =>
        Ok(await _users.ListAsync(role, ct));

    [HttpPut("{id:guid}/role")]
    public async Task<ActionResult<UserDto>> SetRole(Guid id, SetRoleRequest request, CancellationToken ct) =>
        Ok(await _users.SetRoleAsync(id, request.Role, ct));
}