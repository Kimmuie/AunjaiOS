using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Teams;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/teams")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class TeamsController : ControllerBase
{
    private readonly ITeamService _teams;

    public TeamsController(ITeamService teams) => _teams = teams;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TeamDto>>> List(CancellationToken ct) =>
        Ok(await _teams.ListAsync(ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<TeamDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await _teams.GetAsync(id, ct));

    [HttpPost]
    public async Task<ActionResult<TeamDto>> Create(TeamRequest request, CancellationToken ct)
    {
        var team = await _teams.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = team.Id }, team);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<TeamDto>> Update(Guid id, TeamRequest request, CancellationToken ct) =>
        Ok(await _teams.UpdateAsync(id, request, ct));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthPolicies.OwnerOnly)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _teams.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/members")]
    public async Task<IActionResult> AddMember(Guid id, AddMemberRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _teams.AddMemberAsync(id, request, ct));

    [HttpPut("{id:guid}/members/{memberId:guid}")]
    public async Task<ActionResult<TeamMemberDto>> UpdateMember(
        Guid id, Guid memberId, UpdateMemberRequest request, CancellationToken ct) =>
        Ok(await _teams.UpdateMemberAsync(id, memberId, request, ct));

    [HttpPut("{id:guid}/members/{memberId:guid}/commission")]
    public async Task<ActionResult<TeamMemberDto>> SetCommission(
        Guid id, Guid memberId, SetCommissionRequest request, CancellationToken ct) =>
        Ok(await _teams.SetCommissionAsync(id, memberId, request.CommissionPct, ct));

    [HttpDelete("{id:guid}/members/{memberId:guid}")]
    public async Task<IActionResult> RemoveMember(Guid id, Guid memberId, CancellationToken ct)
    {
        await _teams.RemoveMemberAsync(id, memberId, ct);
        return NoContent();
    }

    [HttpPut("{id:guid}/equipment/{equipmentItemId:guid}")]
    public async Task<ActionResult<TeamEquipmentDto>> SetEquipmentStatus(
        Guid id, Guid equipmentItemId, SetEquipmentStatusRequest request, CancellationToken ct) =>
        Ok(await _teams.SetEquipmentStatusAsync(id, equipmentItemId, request.Status, ct));
}