using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Common.Paging;
using AunjaiOS.Application.Customers;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/customers")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class CustomersController : ControllerBase
{
    private readonly ICustomerService _customers;

    public CustomersController(ICustomerService customers) => _customers = customers;

    [HttpGet]
    public async Task<ActionResult<PagedResult<CustomerDto>>> List([FromQuery] CustomerQuery query, CancellationToken ct) =>
        Ok(await _customers.ListAsync(query, ct));

    [HttpGet("stats")]
    public async Task<ActionResult<CustomerStatsDto>> Stats(CancellationToken ct) =>
        Ok(await _customers.StatsAsync(ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<CustomerDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await _customers.GetAsync(id, ct));

    [HttpPost]
    public async Task<ActionResult<CustomerDto>> Create(CustomerRequest request, CancellationToken ct)
    {
        var customer = await _customers.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = customer.Id }, customer);   // 201 + Location header
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<CustomerDto>> Update(Guid id, CustomerRequest request, CancellationToken ct) =>
        Ok(await _customers.UpdateAsync(id, request, ct));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthPolicies.OwnerOnly)]   // stacks with the controller-level policy: BOTH must pass
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _customers.DeleteAsync(id, ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/places")]
    public async Task<IActionResult> AddPlace(Guid id, PlaceRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _customers.AddPlaceAsync(id, request, ct));

    [HttpPut("{id:guid}/places/{placeId:guid}")]
    public async Task<ActionResult<PlaceDto>> UpdatePlace(Guid id, Guid placeId, PlaceRequest request, CancellationToken ct) =>
        Ok(await _customers.UpdatePlaceAsync(id, placeId, request, ct));

    [HttpDelete("{id:guid}/places/{placeId:guid}")]
    public async Task<IActionResult> DeletePlace(Guid id, Guid placeId, CancellationToken ct)
    {
        await _customers.DeletePlaceAsync(id, placeId, ct);
        return NoContent();
    }
}