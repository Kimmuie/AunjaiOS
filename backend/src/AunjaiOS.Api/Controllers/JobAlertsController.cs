using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Jobs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/jobs/alerts")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class JobAlertsController : ControllerBase
{
    private readonly IJobAlertService _alerts;

    public JobAlertsController(IJobAlertService alerts) => _alerts = alerts;

    [HttpGet]
    public async Task<ActionResult<JobAlertsDto>> Get([FromQuery] DateOnly date, CancellationToken ct) =>
        Ok(await _alerts.GetAsync(date, ct));
}
