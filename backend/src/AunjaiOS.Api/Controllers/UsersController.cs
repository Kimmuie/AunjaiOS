using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Common.Paging;
using AunjaiOS.Application.Users;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/users")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class UsersController : ControllerBase
{
    private readonly IUserService _users;

    public UsersController(IUserService users) => _users = users;

    [HttpGet]
    public async Task<ActionResult<PagedResult<UserDto>>> List([FromQuery] UserQuery query, CancellationToken ct) =>
        Ok(await _users.ListAsync(query, ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<UserDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await _users.GetAsync(id, ct));

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<UserDto>> Update(Guid id, UpdateUserRequest request, CancellationToken ct) =>
        Ok(await _users.UpdateUserAsync(id, request, ct));

    [HttpPut("{id:guid}/role")]
    public async Task<ActionResult<UserDto>> SetRole(Guid id, SetRoleRequest request, CancellationToken ct) =>
        Ok(await _users.SetRoleAsync(id, request.Role, ct));

    // from GPT 
    // [HttpDelete("{id:guid}")]
    // [Authorize(Roles = "Owner")]
    // public async Task<IActionResult> DeleteUser(Guid id, CancellationToken ct)
    // {
    //     await _users.DeleteTechnicianAsync(id, ct);
    //     return NoContent();
    // }
}