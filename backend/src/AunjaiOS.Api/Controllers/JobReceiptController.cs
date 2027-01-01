using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Documents;
using AunjaiOS.Application.Jobs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

/// Separate from DocumentsController (admin/owner only), so technicians can open a receipt for their own jobs.
[ApiController]
[Route("api/jobs/{jobId:guid}/receipt")]
[Authorize(Policy = AuthPolicies.TechnicianUp)]
public class JobReceiptController : ControllerBase
{
    private readonly IJobService _jobs;
    private readonly IDocumentService _documents;

    public JobReceiptController(IJobService jobs, IDocumentService documents)
    {
        _jobs = jobs;
        _documents = documents;
    }

    [HttpGet]
    public async Task<ActionResult<ReceiptDto>> Get(Guid jobId, CancellationToken ct)
    {
        var job = await _jobs.GetAsync(jobId, ct);   // 404 for another team's job
        return Ok(await _documents.GetReceiptAsync(job.CustomerId, jobId, ct));
    }
}
