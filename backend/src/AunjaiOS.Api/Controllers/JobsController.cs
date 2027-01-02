using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Common.Paging;
using AunjaiOS.Application.Jobs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api/jobs")]
[Authorize(Policy = AuthPolicies.TechnicianUp)]   // team/leader rules are checked inside JobService
public class JobsController : ControllerBase
{
    private readonly IJobService _jobs;

    public JobsController(IJobService jobs) => _jobs = jobs;

    [HttpGet]
    public async Task<ActionResult<PagedResult<JobListDto>>> List([FromQuery] JobQuery query, CancellationToken ct) =>
        Ok(await _jobs.ListAsync(query, ct));

    [HttpGet("version")]
    public async Task<IActionResult> Version(CancellationToken ct) =>
        Ok(new { version = await _jobs.VersionAsync(ct) });

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<JobDetailDto>> Get(Guid id, CancellationToken ct) =>
        Ok(await _jobs.GetAsync(id, ct));

    [HttpGet("price-list")]
    public async Task<ActionResult<IReadOnlyList<PriceServiceDto>>> PriceList(CancellationToken ct) =>
        Ok(await _jobs.PriceListAsync(ct));

    [HttpGet("next-number")]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<ActionResult<NextJobNumberDto>> NextNumber([FromQuery] DateOnly date, CancellationToken ct) =>
        Ok(await _jobs.PreviewNumberAsync(date, ct));

    [HttpPost]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<ActionResult<JobDetailDto>> Create(JobRequest request, CancellationToken ct)
    {
        var job = await _jobs.CreateAsync(request, ct);
        return CreatedAtAction(nameof(Get), new { id = job.Id }, job);
    }

    [HttpPut("{id:guid}")]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<ActionResult<JobDetailDto>> Update(Guid id, JobRequest request, CancellationToken ct) =>
        Ok(await _jobs.UpdateAsync(id, request, ct));

    [HttpDelete("{id:guid}")]
    [Authorize(Policy = AuthPolicies.AdminOrOwner)]
    public async Task<IActionResult> Deactivate(Guid id, CancellationToken ct)
    {
        await _jobs.DeactivateAsync(id, ct);
        return NoContent();
    }

    [HttpPut("{id:guid}/work")]
    public async Task<ActionResult<JobDetailDto>> SaveWork(Guid id, JobWorkRequest request, CancellationToken ct) =>
        Ok(await _jobs.SaveWorkAsync(id, request, ct));

    [HttpPut("{id:guid}/status")]
    public async Task<ActionResult<JobDetailDto>> SetStatus(Guid id, SetJobStatusRequest request, CancellationToken ct) =>
        Ok(await _jobs.SetStatusAsync(id, request.Status, ct));
}