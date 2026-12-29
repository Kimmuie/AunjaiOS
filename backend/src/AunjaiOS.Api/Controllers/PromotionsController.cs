using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Promotions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/promotions")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class PromotionsController : ControllerBase
{
    private readonly IPromotionService _service;

    public PromotionsController(IPromotionService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct) => Ok(await _service.ListAsync(ct));

    [HttpGet("cards")]
    public async Task<IActionResult> Cards(CancellationToken ct) => Ok(await _service.CardsAsync(ct));

    [HttpGet("{id:guid}/usage")]
    public async Task<IActionResult> Usage(Guid id, CancellationToken ct) => Ok(await _service.UsageAsync(id, ct));

    [HttpPost("preview")]
    public async Task<IActionResult> Preview(PromotionPreviewRequest request, CancellationToken ct) =>
        Ok(await _service.PreviewAsync(request, ct));

    [HttpPost]
    public async Task<IActionResult> Create(PromotionRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _service.CreateAsync(request, ct));

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, PromotionRequest request, CancellationToken ct) =>
        Ok(await _service.UpdateAsync(id, request, ct));

    [HttpPut("{id:guid}/active")]
    public async Task<IActionResult> SetActive(Guid id, SetPromotionActiveRequest request, CancellationToken ct)
    {
        await _service.SetActiveAsync(id, request.IsActive, ct);
        return NoContent();
    }
}