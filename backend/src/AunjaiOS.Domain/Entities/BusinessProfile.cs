namespace AunjaiOS.Domain.Entities;

/// The seller printed on quotations and receipts. One row per customer type:
/// individuals get the shop's header, companies get the company's.
public class BusinessProfile : BaseEntity
{
    public CustomerType CustomerType { get; set; }

    public string Name { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? TaxId { get; set; }
    public string? Phone { get; set; }
    public string? LineId { get; set; }
    public string? LogoUrl { get; set; }
    public string? StampUrl { get; set; }  // picture on the stamp and reward boxes; null = plain yellow
    public string? CardUrl { get; set; }   // stamp card background; null = the built-in picture

    // Printed on the receipt
    public string? BankCode { get; set; }
    public string? AccountName { get; set; }
    public string? AccountNumber { get; set; }
    public string? QrUrl { get; set; }   // payment QR picture, shown to technicians
}