namespace AunjaiOS.Application.Documents;

public interface IDocumentService
{
    Task<IReadOnlyList<BusinessProfileDto>> ListProfilesAsync(CancellationToken ct);
    Task<BusinessProfileDto> SaveProfileAsync(BusinessProfileDto request, CancellationToken ct);

    Task<IReadOnlyList<NotePresetDto>> ListPresetsAsync(CancellationToken ct);
    Task<NotePresetDto> CreatePresetAsync(NotePresetRequest request, CancellationToken ct);
    Task<NotePresetDto> UpdatePresetAsync(Guid id, NotePresetRequest request, CancellationToken ct);
    Task DeletePresetAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<JobNoteDto>> ListNotesAsync(Guid jobId, DocumentKind kind, CancellationToken ct);
    Task SaveNotesAsync(Guid jobId, DocumentKind kind, List<JobNoteDto> notes, CancellationToken ct);
}
