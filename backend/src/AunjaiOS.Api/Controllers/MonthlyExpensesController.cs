using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.MonthlyExpenses;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/monthly-expenses")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class MonthlyExpensesController : ControllerBase
{
    private readonly IMonthlyExpenseService _service;

    public MonthlyExpensesController(IMonthlyExpenseService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct) => Ok(await _service.ListAsync(ct));

    [HttpPut("{userId:guid}")]
    public async Task<IActionResult> Save(Guid userId, List<MonthlyExpenseInput> rows, CancellationToken ct)
    {
        await _service.SaveAsync(userId, rows, ct);
        return NoContent();
    }
}
