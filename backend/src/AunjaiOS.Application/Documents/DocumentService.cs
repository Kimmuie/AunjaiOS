namespace AunjaiOS.Application.Documents;

/// Data behind quotations and receipts. Admin/owner only (enforced by the controller).
public class DocumentService : IDocumentService
{
    private const int MaxNotes = 20;
    private const string ShopName = "ร้านอุ่นใจแอร์ & เซอร์วิส";

    private readonly IApplicationDbContext _db;

    public DocumentService(IApplicationDbContext db) => _db = db;

    // ------------------------------------------------------------ headers + bank

    /// Always returns both customer types, so the screens never meet a missing header.
    public async Task<IReadOnlyList<BusinessProfileDto>> ListProfilesAsync(CancellationToken ct)
    {
        var saved = await _db.BusinessProfiles.AsNoTracking().ToListAsync(ct);

        return Enum.GetValues<CustomerType>()
            .Select(type => saved.FirstOrDefault(p => p.CustomerType == type) is { } p
                ? ToDto(p)
                : new BusinessProfileDto(type, type == CustomerType.Individual ? ShopName : "",
                    null, null, null, null, null, null, null, null, null, null, null))
            .ToList();
    }

    public async Task<BusinessProfileDto> SaveProfileAsync(BusinessProfileDto r, CancellationToken ct)
    {
        if (!Enum.IsDefined(r.CustomerType)) throw new BadRequestException("Customer type is not valid.");

        var logo = Check.Optional(r.LogoUrl, 200, "Logo");
        if (logo is not null && !logo.StartsWith("/api/avatars/"))   // only images uploaded to this server
            throw new BadRequestException("Logo is not valid.");
        var qr = Check.Optional(r.QrUrl, 200, "QR");
        if (qr is not null && !qr.StartsWith("/api/avatars/"))
            throw new BadRequestException("QR image is not valid.");

        var card = Check.Optional(r.CardUrl, 200, "Card");
        if (card is not null && !card.StartsWith("/api/avatars/"))
            throw new BadRequestException("Card image is not valid.");

        var stamp = Check.Optional(r.StampUrl, 200, "Stamp picture");
        if (stamp is not null && !stamp.StartsWith("/api/avatars/"))
            throw new BadRequestException("Stamp picture is not valid.");

        var profile = await _db.BusinessProfiles.FirstOrDefaultAsync(p => p.CustomerType == r.CustomerType, ct);
        if (profile is null)
        {
            profile = new BusinessProfile { CustomerType = r.CustomerType };
            _db.BusinessProfiles.Add(profile);
        }

        profile.Name = Check.Required(r.Name, 200, "Name");
        profile.Address = Check.Optional(r.Address, 500, "Address");
        profile.TaxId = Check.Optional(r.TaxId, 20, "Tax ID");
        profile.Phone = Check.Optional(r.Phone, 30, "Phone");
        profile.LineId = Check.Optional(r.LineId, 100, "Line");
        profile.LogoUrl = logo;
        profile.BankCode = Check.Optional(r.BankCode, 20, "Bank");
        profile.AccountName = Check.Optional(r.AccountName, 200, "Account name");
        profile.AccountNumber = Check.Optional(r.AccountNumber, 30, "Account number");

        profile.QrUrl = qr;
        profile.CardUrl = card;
        profile.StampUrl = stamp;

        await _db.SaveChangesAsync(ct);
        return ToDto(profile);
    }

    private static BusinessProfileDto ToDto(BusinessProfile p) =>
        new(p.CustomerType, p.Name, p.Address, p.TaxId, p.Phone, p.LineId, p.LogoUrl,
            p.BankCode, p.AccountName, p.AccountNumber, p.QrUrl, p.CardUrl, p.StampUrl);

    // ------------------------------------------------------------ receipt

    public async Task<ReceiptDto> GetReceiptAsync(Guid customerId, Guid jobId, CancellationToken ct)
    {
        // IgnoreQueryFilters: an old job can still print the name of a deactivated customer.
        var customer = await _db.Customers.IgnoreQueryFilters().AsNoTracking()
                           .Where(c => c.Id == customerId)
                           .Select(c => new ReceiptCustomerDto(c.Type, c.Name, c.TaxId, c.CompanyAddress, c.ContactPhone))
                           .FirstOrDefaultAsync(ct)
                       ?? throw new NotFoundException("Customer not found.");
        var seller = (await ListProfilesAsync(ct)).First(p => p.CustomerType == customer.Type);
        var notes = await ListNotesAsync(jobId, DocumentKind.Receipt, ct);
        return new ReceiptDto(customer, seller, notes);
    }

    // ------------------------------------------------------------ note presets

    public async Task<IReadOnlyList<NotePresetDto>> ListPresetsAsync(CancellationToken ct) =>
        await _db.NotePresets.AsNoTracking()
            .OrderBy(n => n.CreatedAt)
            .Select(n => new NotePresetDto(n.Id, n.Text, n.Color))
            .ToListAsync(ct);

    public async Task<NotePresetDto> CreatePresetAsync(NotePresetRequest r, CancellationToken ct)
    {
        var preset = new NotePreset();
        Fill(preset, r);
        _db.NotePresets.Add(preset);
        await _db.SaveChangesAsync(ct);
        return new NotePresetDto(preset.Id, preset.Text, preset.Color);
    }

    public async Task<NotePresetDto> UpdatePresetAsync(Guid id, NotePresetRequest r, CancellationToken ct)
    {
        var preset = await FindPresetAsync(id, ct);
        Fill(preset, r);
        await _db.SaveChangesAsync(ct);
        return new NotePresetDto(preset.Id, preset.Text, preset.Color);
    }

    public async Task DeletePresetAsync(Guid id, CancellationToken ct)
    {
        _db.NotePresets.Remove(await FindPresetAsync(id, ct));   // soft delete
        await _db.SaveChangesAsync(ct);
    }

    private static void Fill(NotePreset preset, NotePresetRequest r)
    {
        if (!Enum.IsDefined(r.Color)) throw new BadRequestException("Color is not valid.");
        preset.Text = Check.Required(r.Text, 200, "Note");
        preset.Color = r.Color;
    }

    private async Task<NotePreset> FindPresetAsync(Guid id, CancellationToken ct) =>
        await _db.NotePresets.FirstOrDefaultAsync(n => n.Id == id, ct)
        ?? throw new NotFoundException("Note not found.");

    // ------------------------------------------------------------ notes on one job

    public async Task<IReadOnlyList<JobNoteDto>> ListNotesAsync(Guid jobId, DocumentKind kind, CancellationToken ct) =>
        await _db.JobNotes.AsNoTracking()
            .Where(n => n.JobId == jobId && n.Kind == kind)
            .OrderBy(n => n.SortOrder)
            .Select(n => new JobNoteDto(n.Text, n.Color))
            .ToListAsync(ct);

    /// The whole list is sent each time and replaces the old one.
    public async Task SaveNotesAsync(Guid jobId, DocumentKind kind, List<JobNoteDto> notes, CancellationToken ct)
    {
        if (!await _db.Jobs.AnyAsync(j => j.Id == jobId, ct)) throw new NotFoundException("Job not found.");
        if (notes.Count > MaxNotes) throw new BadRequestException($"At most {MaxNotes} notes.");

        var rows = notes.Select((n, index) =>
        {
            if (!Enum.IsDefined(n.Color)) throw new BadRequestException("Color is not valid.");
            return new JobNote
            {
                JobId = jobId, Kind = kind, Color = n.Color, SortOrder = index,
                Text = Check.Required(n.Text, 200, "Note")
            };
        }).ToList();

        var old = await _db.JobNotes.Where(n => n.JobId == jobId && n.Kind == kind).ToListAsync(ct);
        _db.JobNotes.RemoveRange(old);
        _db.JobNotes.AddRange(rows);
        await _db.SaveChangesAsync(ct);
    }
}