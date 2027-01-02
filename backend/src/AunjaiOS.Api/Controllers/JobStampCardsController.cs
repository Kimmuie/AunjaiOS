using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Jobs;
using AunjaiOS.Application.Promotions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

/// Separate from PromotionsController (admin/owner only), so technicians can see the cards for their own jobs.
[ApiController]
[Route("api/jobs/{jobId:guid}/stamp-cards")]
[Authorize(Policy = AuthPolicies.TechnicianUp)]
public class JobStampCardsController : ControllerBase
{
    private readonly IJobService _jobs;
    private readonly IPromotionService _promotions;

    public JobStampCardsController(IJobService jobs, IPromotionService promotions)
    {
        _jobs = jobs;
        _promotions = promotions;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<JobStampCardDto>>> Get(Guid jobId, CancellationToken ct)
    {
        var job = await _jobs.GetAsync(jobId, ct);   // 404 for another team's job
        return Ok(await _promotions.CardsOfPhoneAsync(job.CustomerPhone, ct));
    }
}
