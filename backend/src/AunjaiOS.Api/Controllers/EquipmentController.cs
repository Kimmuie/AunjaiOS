using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Equipment;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/equipment")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class EquipmentController : ControllerBase
{
    private readonly IEquipmentService _equipment;

    public EquipmentController(IEquipmentService equipment) => _equipment = equipment;

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<EquipmentItemDto>>> List(CancellationToken ct) =>
        Ok(await _equipment.ListAsync(ct));

    [HttpPost]
    public async Task<IActionResult> Create(EquipmentRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _equipment.CreateAsync(request, ct));

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<EquipmentItemDto>> Update(Guid id, EquipmentRequest request, CancellationToken ct) =>
        Ok(await _equipment.UpdateAsync(id, request, ct));

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await _equipment.DeleteAsync(id, ct);
        return NoContent();
    }
}