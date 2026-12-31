using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Teams;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/my-team")]
[Authorize(Policy = AuthPolicies.TechnicianUp)]   // membership and leader rules are checked inside MyTeamService
public class MyTeamController : ControllerBase
{
    private readonly IMyTeamService _service;

    public MyTeamController(IMyTeamService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<MyTeamsDto>> Get(CancellationToken ct) => Ok(await _service.GetAsync(ct));

    [HttpPut("{teamId:guid}/stock")]
    public async Task<IActionResult> SaveStock(Guid teamId, SaveStockRequest request, CancellationToken ct)
    {
        await _service.SaveStockAsync(teamId, request, ct);
        return NoContent();
    }
}
