using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/finance")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class FinanceController : ControllerBase
{
    private readonly IFinanceService _service;

    public FinanceController(IFinanceService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> List(DateOnly? from, DateOnly? to, CancellationToken ct) =>
        Ok(await _service.ListAsync(from, to, ct));

    [HttpGet("services")]
    public async Task<IActionResult> Services(DateOnly from, DateOnly to, CancellationToken ct) =>
        Ok(await _service.ServiceIncomeAsync(from, to, ct));
        
    [HttpPost]
    public async Task<IActionResult> Create(FinanceRequest request, CancellationToken ct)
    {
        await _service.CreateAsync(request, ct);
        return NoContent();
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, FinanceRequest request, CancellationToken ct)
    {
        await _service.UpdateAsync(id, request, ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteAsync(id, ct);
        return NoContent();
    }
}
