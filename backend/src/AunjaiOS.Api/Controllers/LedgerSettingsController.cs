using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.LedgerSettings;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/settings/ledger")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class LedgerSettingsController : ControllerBase
{
    private readonly ILedgerSettingsService _ledger;

    public LedgerSettingsController(ILedgerSettingsService ledger) => _ledger = ledger;

    [HttpGet("categories")]
    public async Task<ActionResult<IReadOnlyList<LedgerCategoryDto>>> ListCategories(CancellationToken ct) =>
        Ok(await _ledger.ListCategoriesAsync(ct));

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory(LedgerCategoryRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _ledger.CreateCategoryAsync(request, ct));

    [HttpPut("categories/{id:guid}")]
    public async Task<ActionResult<LedgerCategoryDto>> UpdateCategory(Guid id, LedgerCategoryRequest request, CancellationToken ct) =>
        Ok(await _ledger.UpdateCategoryAsync(id, request, ct));

    [HttpDelete("categories/{id:guid}")]
    public async Task<IActionResult> DeleteCategory(Guid id, CancellationToken ct)
    {
        await _ledger.DeleteCategoryAsync(id, ct);
        return NoContent();
    }

    [HttpGet("items")]
    public async Task<ActionResult<IReadOnlyList<LedgerItemDto>>> ListItems([FromQuery] Guid? categoryId, CancellationToken ct) =>
        Ok(await _ledger.ListItemsAsync(categoryId, ct));

    [HttpPost("items")]
    public async Task<IActionResult> CreateItem(LedgerItemRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _ledger.CreateItemAsync(request, ct));

    [HttpPut("items/{id:guid}")]
    public async Task<ActionResult<LedgerItemDto>> UpdateItem(Guid id, LedgerItemRequest request, CancellationToken ct) =>
        Ok(await _ledger.UpdateItemAsync(id, request, ct));

    [HttpDelete("items/{id:guid}")]
    public async Task<IActionResult> DeleteItem(Guid id, CancellationToken ct)
    {
        await _ledger.DeleteItemAsync(id, ct);
        return NoContent();
    }
}