namespace AunjaiOS.Application.Documents;

/// Used both ways: the same fields are read and saved.
public record BusinessProfileDto(
    CustomerType CustomerType, string Name, string? Address, string? TaxId, string? Phone, string? LineId,
    string? LogoUrl, string? BankCode, string? AccountName, string? AccountNumber);

public record NotePresetDto(Guid Id, string Text, NoteColor Color);
public record NotePresetRequest(string Text, NoteColor Color);

public record JobNoteDto(string Text, NoteColor Color);
