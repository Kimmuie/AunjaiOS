using AunjaiOS.Api.Authorization;
using AunjaiOS.Application.Documents;
using AunjaiOS.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AunjaiOS.Api.Controllers;

[ApiController]
[Route("api")]
[Authorize(Policy = AuthPolicies.AdminOrOwner)]
public class DocumentsController : ControllerBase
{
    private readonly IDocumentService _documents;

    public DocumentsController(IDocumentService documents) => _documents = documents;

    [HttpGet("settings/documents/profiles")]
    public async Task<ActionResult<IReadOnlyList<BusinessProfileDto>>> Profiles(CancellationToken ct) =>
        Ok(await _documents.ListProfilesAsync(ct));

    [HttpPut("settings/documents/profiles")]
    public async Task<ActionResult<BusinessProfileDto>> SaveProfile(BusinessProfileDto request, CancellationToken ct) =>
        Ok(await _documents.SaveProfileAsync(request, ct));

    [HttpGet("settings/documents/notes")]
    public async Task<ActionResult<IReadOnlyList<NotePresetDto>>> Presets(CancellationToken ct) =>
        Ok(await _documents.ListPresetsAsync(ct));

    [HttpPost("settings/documents/notes")]
    public async Task<IActionResult> CreatePreset(NotePresetRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await _documents.CreatePresetAsync(request, ct));

    [HttpPut("settings/documents/notes/{id:guid}")]
    public async Task<ActionResult<NotePresetDto>> UpdatePreset(Guid id, NotePresetRequest request, CancellationToken ct) =>
        Ok(await _documents.UpdatePresetAsync(id, request, ct));

    [HttpDelete("settings/documents/notes/{id:guid}")]
    public async Task<IActionResult> DeletePreset(Guid id, CancellationToken ct)
    {
        await _documents.DeletePresetAsync(id, ct);
        return NoContent();
    }

    [HttpGet("jobs/{jobId:guid}/notes/{kind}")]
    public async Task<ActionResult<IReadOnlyList<JobNoteDto>>> Notes(Guid jobId, DocumentKind kind, CancellationToken ct) =>
        Ok(await _documents.ListNotesAsync(jobId, kind, ct));

    [HttpPut("jobs/{jobId:guid}/notes/{kind}")]
    public async Task<IActionResult> SaveNotes(Guid jobId, DocumentKind kind, List<JobNoteDto> notes, CancellationToken ct)
    {
        await _documents.SaveNotesAsync(jobId, kind, notes, ct);
        return NoContent();
    }
}
