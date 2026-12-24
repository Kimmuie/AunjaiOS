using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Common.Paging;
using AunjaiOS.Application.Expenses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/expenses")]
[Authorize(Policy = AuthPolicies.TechnicianUp)]   // technician, admin, owner
public class ExpensesController : ControllerBase
{
    private readonly IExpenseService _expenses;

    public ExpensesController(IExpenseService expenses) => _expenses = expenses;

    // ----- my own expenses

    [HttpPost]
    public async Task<IActionResult> Submit(ExpenseRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _expenses.SubmitAsync(request, ct));

    [HttpGet("mine")]
    public async Task<ActionResult<PagedResult<ExpenseDto>>> ListMine([FromQuery] ExpenseQuery query, CancellationToken ct) =>
        Ok(await _expenses.ListMineAsync(query, ct));

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ExpenseDto>> UpdateMine(Guid id, ExpenseRequest request, CancellationToken ct) =>
        Ok(await _expenses.UpdateMineAsync(id, request, ct));

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> DeleteMine(Guid id, CancellationToken ct)
    {
        await _expenses.DeleteMineAsync(id, ct);
        return NoContent();
    }

    // ----- admin / owner (stacks with the class policy: BOTH must pass)

    [HttpGet]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<ActionResult<PagedResult<ExpenseDto>>> List([FromQuery] ExpenseQuery query, CancellationToken ct) =>
        Ok(await _expenses.ListAsync(query, ct));

    [HttpPost("{id:guid}/approve")]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<ActionResult<ExpenseDto>> Approve(Guid id, CancellationToken ct) =>
        Ok(await _expenses.ApproveAsync(id, ct));

    [HttpPost("{id:guid}/reject")]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<ActionResult<ExpenseDto>> Reject(Guid id, CancellationToken ct) =>
        Ok(await _expenses.RejectAsync(id, ct));
}