namespace AunjaiOS.Application.Documents;

/// Used both ways: the same fields are read and saved.
public record BusinessProfileDto(
    CustomerType CustomerType, string Name, string? Address, string? TaxId, string? Phone, string? LineId,
    string? LogoUrl, string? BankCode, string? AccountName, string? AccountNumber, string? QrUrl,
    string? CardUrl, string? StampUrl);

public record NotePresetDto(Guid Id, string Text, NoteColor Color);
public record NotePresetRequest(string Text, NoteColor Color);

public record JobNoteDto(string Text, NoteColor Color);

/// Everything around the job that a receipt needs. Only the customer fields that are printed.
public record ReceiptCustomerDto(CustomerType Type, string Name, string? TaxId, string? CompanyAddress, string ContactPhone);
public record ReceiptDto(ReceiptCustomerDto Customer, BusinessProfileDto Seller, IReadOnlyList<JobNoteDto> Notes);