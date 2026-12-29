using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Commissions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/commissions")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class CommissionsController : ControllerBase
{
    private readonly ICommissionService _service;

    public CommissionsController(ICommissionService service) => _service = service;

    [HttpGet("{date}")]
    public async Task<ActionResult<CommissionDayDto>> Get(DateOnly date, CancellationToken ct) =>
        Ok(await _service.GetDayAsync(date, ct));

    // ---- edits: saved at once, paid only when approved ----

    [HttpPut("{date}/jobs/{jobId:guid}")]
    public async Task<IActionResult> EditJob(DateOnly date, Guid jobId, EditCommissionRequest request, CancellationToken ct)
    {
        await _service.EditJobAsync(date, jobId, request, ct);
        return NoContent();
    }

    [HttpPut("{date}/teams/{teamId:guid}/extra")]
    public async Task<IActionResult> EditExtra(DateOnly date, Guid teamId, EditCommissionRequest request, CancellationToken ct)
    {
        await _service.EditExtraAsync(date, teamId, request, ct);
        return NoContent();
    }

    [HttpPut("{date}/expenses")]
    public async Task<IActionResult> EditExpense(DateOnly date, EditExpenseRequest request, CancellationToken ct)
    {
        await _service.EditExpenseAsync(date, request, ct);
        return NoContent();
    }

    // ---- approvals ----

    [HttpPost("{date}/teams/{teamId:guid}/approve")]
    public async Task<IActionResult> ApproveTeam(DateOnly date, Guid teamId, ApproveTeamRequest request, CancellationToken ct)
    {
        await _service.ApproveTeamAsync(date, teamId, request, ct);
        return NoContent();
    }

    [HttpPost("{date}/expenses/approve")]
    public async Task<IActionResult> ApproveExpenses(DateOnly date, ApproveExpensesRequest request, CancellationToken ct)
    {
        await _service.ApproveExpensesAsync(date, request, ct);
        return NoContent();
    }
}