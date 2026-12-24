using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Catalog;
using AunjaiOS.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/catalog")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class CatalogController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public CatalogController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet("matrix")]
    public async Task<ActionResult<CatalogMatrixDto>> Matrix([FromQuery] bool includeInactive, CancellationToken ct) =>
        Ok(await _catalog.GetMatrixAsync(includeInactive, ct));

    [HttpGet("services/{id:guid}")]
    public async Task<ActionResult<ServiceDto>> GetService(Guid id, CancellationToken ct) =>
        Ok(await _catalog.GetServiceAsync(id, ct));

    [HttpPost("services")]
    public async Task<ActionResult<ServiceDto>> CreateService(ServiceRequest request, CancellationToken ct)
    {
        var service = await _catalog.CreateServiceAsync(request, ct);
        return CreatedAtAction(nameof(GetService), new { id = service.Id }, service);
    }

    [HttpPut("services/{id:guid}")]
    public async Task<ActionResult<ServiceDto>> UpdateService(Guid id, ServiceRequest request, CancellationToken ct) =>
        Ok(await _catalog.UpdateServiceAsync(id, request, ct));

    [HttpDelete("services/{id:guid}")]
    [Authorize(Policy = AuthPolicies.OwnerOnly)]
    public async Task<IActionResult> DeleteService(Guid id, CancellationToken ct)
    {
        await _catalog.DeleteServiceAsync(id, ct);
        return NoContent();
    }

    [HttpPut("services/{id:guid}/tiers/{tierType}")]
    public async Task<ActionResult<TierCellDto>> UpsertTier(
        Guid id, ServiceTierType tierType, TierRequest request, CancellationToken ct) =>
        Ok(await _catalog.UpsertTierAsync(id, tierType, request, ct));

    [HttpDelete("services/{id:guid}/tiers/{tierType}")]
    public async Task<IActionResult> DeleteTier(Guid id, ServiceTierType tierType, CancellationToken ct)
    {
        await _catalog.DeleteTierAsync(id, tierType, ct);
        return NoContent();
    }

    [HttpPut("rules/{tierType}")]
    [Authorize(Policy = AuthPolicies.OwnerOnly)]
    public async Task<ActionResult<TierRuleDto>> SetRule(ServiceTierType tierType, TierRuleRequest request, CancellationToken ct) =>
        Ok(await _catalog.SetRuleAsync(tierType, request, ct));
}