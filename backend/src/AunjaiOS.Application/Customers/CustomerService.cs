using System.Text.RegularExpressions;
using AunjaiOS.Application.Jobs;

namespace AunjaiOS.Application.Customers;

public class CustomerService : ICustomerService
{
    private static readonly Regex PhonePattern = new(@"^[0-9+\-\s()]{8,20}$", RegexOptions.Compiled);

    private readonly IApplicationDbContext _db;
    private readonly ICodeGenerator _codes;

    public CustomerService(IApplicationDbContext db, ICodeGenerator codes)
    {
        _db = db;
        _codes = codes;
    }

    // ------------------------------------------------------------ queries

    public async Task<PagedResult<CustomerDto>> ListAsync(CustomerQuery q, CancellationToken ct)
    {
        // AsNoTracking: we only read, so EF doesn't need to watch these objects for changes (faster).
        var query = _db.Customers.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(q.Search))
        {
            var term = q.Search.Trim().ToLower();
            query = query.Where(c =>
                c.Name.ToLower().Contains(term) ||
                c.Code.ToLower().Contains(term) ||
                c.ContactPhone.Contains(term) ||
                (c.LineId != null && c.LineId.ToLower().Contains(term)) ||
                (c.Facebook != null && c.Facebook.ToLower().Contains(term)));
        }

        if (q.Type is not null)
        {
            var type = q.Type.Value;
            query = query.Where(c => c.Type == type);
        }

        // ThenBy(Id) makes the order fully deterministic, so a row can't appear on two pages.
        query = q.Sort switch
        {
            CustomerSort.CodeDesc => query.OrderByDescending(c => c.Code).ThenBy(c => c.Id),
            CustomerSort.NameAsc  => query.OrderBy(c => c.Name).ThenBy(c => c.Id),
            CustomerSort.NameDesc => query.OrderByDescending(c => c.Name).ThenBy(c => c.Id),
            CustomerSort.Newest   => query.OrderByDescending(c => c.CreatedAt).ThenBy(c => c.Id),
            _                     => query.OrderBy(c => c.Code).ThenBy(c => c.Id)
        };

        var page = await Project(query).ToPagedAsync(q.Page, q.PageSize, ct);
        return page with { Items = await WithNextServiceAsync(page.Items, ct) };
    }

    public async Task<CustomerStatsDto> StatsAsync(CancellationToken ct)
    {
        var total = await _db.Customers.CountAsync(ct);

        // "Repeat customer" = at least 2 completed jobs
        var repeat = await _db.Customers.CountAsync(c =>
            _db.Jobs.Count(j => j.CustomerId == c.Id && j.Status == JobStatus.Completed) >= 2, ct);

        return new CustomerStatsDto(total, repeat);
    }

    public async Task<CustomerDto> GetAsync(Guid id, CancellationToken ct)
    {
        var customer = await Project(_db.Customers.AsNoTracking().Where(c => c.Id == id)).FirstOrDefaultAsync(ct)
                       ?? throw new NotFoundException("Customer not found.");
        return (await WithNextServiceAsync([customer], ct))[0];
    }

    /// The customer shows the earliest date that is still open (see ServiceSchedule.CurrentCyclesAsync).
    private async Task<IReadOnlyList<CustomerDto>> WithNextServiceAsync(
        IReadOnlyList<CustomerDto> customers, CancellationToken ct)
    {
        var schedule = await ServiceSchedule.LoadAsync(_db, ct);
        var cycles = await schedule.CurrentCyclesAsync(_db, customers.Select(c => c.Id).ToList(), ct);
        var due = cycles.Where(c => c.Due is not null)
            .GroupBy(c => c.CustomerId)
            .ToDictionary(g => g.Key, g => g.Min(c => c.Due!.Value));

        return customers
            .Select(c => due.TryGetValue(c.Id, out var date) ? c with { NextServiceDate = date } : c)
            .ToList();
    }

    // One shape for list and detail. EF turns this into a single SQL query.
    private IQueryable<CustomerDto> Project(IQueryable<Customer> query) =>
        query.Select(c => new CustomerDto(
            c.Id, c.Code, c.Name, c.Type, c.TaxId, c.CompanyAddress, c.ContactPhone, c.LineId, c.Facebook, c.Notes,
            _db.Jobs.Count(j => j.CustomerId == c.Id && j.Status == JobStatus.Completed),
            c.Places.OrderByDescending(p => p.IsDefault).ThenBy(p => p.CreatedAt)
                .Select(p => new PlaceDto(p.Id, p.PlaceName, p.GoogleMapsUrl, p.Label, p.Lat, p.Lng, p.IsDefault))
                .ToList()));

    // ------------------------------------------------------------ customer commands

    public async Task<CustomerDto> CreateAsync(CustomerRequest r, CancellationToken ct)
    {
        var customer = new Customer();
        FillCustomer(customer, r);

        var placeRequests = r.Places ?? new List<PlaceRequest>();
        if (placeRequests.Count(p => p.IsDefault) > 1)
            throw new BadRequestException("Only one place can be the default.");

        foreach (var pr in placeRequests)
        {
            var place = new CustomerPlace();
            FillPlace(place, pr);
            customer.Places.Add(place);
        }
        EnsureOneDefault(customer.Places);

        // Generated LAST: a request rejected by validation never uses up a number.
        customer.Code = await _codes.NextAsync(CodeKind.Customer, ct);

        _db.Customers.Add(customer);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(customer.Id, ct);
    }

    public async Task<CustomerDto> UpdateAsync(Guid id, CustomerRequest r, CancellationToken ct)
    {
        if (r.Places is { Count: > 0 })
            throw new BadRequestException("Places are changed through the places endpoints, not here.");

        var customer = await _db.Customers.FirstOrDefaultAsync(c => c.Id == id, ct)
                       ?? throw new NotFoundException("Customer not found.");

        FillCustomer(customer, r);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var customer = await LoadWithPlacesAsync(id, ct);

        if (await _db.Jobs.AnyAsync(j => j.CustomerId == id, ct))
            throw new ConflictException("This customer has service jobs and cannot be deleted.");

        _db.Customers.Remove(customer);   // becomes a soft delete; the loaded places are soft-deleted with it
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ place commands

    public async Task<PlaceDto> AddPlaceAsync(Guid customerId, PlaceRequest r, CancellationToken ct)
    {
        var customer = await LoadWithPlacesAsync(customerId, ct);

        var place = new CustomerPlace { CustomerId = customer.Id };
        FillPlace(place, r);
        _db.CustomerPlaces.Add(place);   // explicit Add = "this is NEW, INSERT it"

        // EF may have already linked the new place into customer.Places, so merge without duplicating it
        var all = customer.Places.Union(new[] { place }).ToList();
        if (place.IsDefault || all.Count == 1) SetDefault(all, place);

        await _db.SaveChangesAsync(ct);
        return PlaceDto.From(place);
    }

    public async Task<PlaceDto> UpdatePlaceAsync(Guid customerId, Guid placeId, PlaceRequest r, CancellationToken ct)
    {
        var customer = await LoadWithPlacesAsync(customerId, ct);
        var place = customer.Places.FirstOrDefault(p => p.Id == placeId)
                    ?? throw new NotFoundException("Place not found.");

        FillPlace(place, r);

        // To move the default, set ANOTHER place as default. A customer always keeps one.
        if (place.IsDefault) SetDefault(customer.Places, place);
        else EnsureOneDefault(customer.Places);

        await _db.SaveChangesAsync(ct);
        return PlaceDto.From(place);
    }

    public async Task DeletePlaceAsync(Guid customerId, Guid placeId, CancellationToken ct)
    {
        var customer = await LoadWithPlacesAsync(customerId, ct);
        var place = customer.Places.FirstOrDefault(p => p.Id == placeId)
                    ?? throw new NotFoundException("Place not found.");

        if (await _db.Jobs.AnyAsync(j => j.PlaceId == placeId, ct))
            throw new ConflictException("This place is used by service jobs and cannot be deleted.");

        _db.CustomerPlaces.Remove(place);   // soft delete
        EnsureOneDefault(customer.Places.Where(p => p != place));   // if it was the default, promote another

        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ helpers

    private async Task<Customer> LoadWithPlacesAsync(Guid id, CancellationToken ct) =>
        await _db.Customers.Include(c => c.Places).FirstOrDefaultAsync(c => c.Id == id, ct)
        ?? throw new NotFoundException("Customer not found.");

    private static void FillCustomer(Customer c, CustomerRequest r)
    {
        if (!Enum.IsDefined(r.Type)) throw new BadRequestException("Customer type is not valid.");

        var phone = Check.Required(r.ContactPhone, 30, "Phone");
        if (!PhonePattern.IsMatch(phone))
            throw new BadRequestException("Phone may contain only digits, spaces, +, - and parentheses (8-20 characters).");

        var taxId = Check.Optional(r.TaxId, 30, "Tax ID")?.Replace("-", "").Replace(" ", "");
        if (taxId is not null && (taxId.Length != 13 || !taxId.All(char.IsAsciiDigit)))
            throw new BadRequestException("Tax ID must be 13 digits.");

        c.Name = Check.Required(r.Name, 200, "Name");
        c.Type = r.Type;
        c.ContactPhone = phone;
        c.TaxId = taxId;
        c.CompanyAddress = Check.Optional(r.CompanyAddress, 500, "Company address");
        c.LineId = Check.Optional(r.LineId, 100, "LINE ID");
        c.Facebook = Check.Optional(r.Facebook, 100, "Facebook");
        c.Notes = Check.Optional(r.Notes, 1000, "Notes");
    }

    private static void FillPlace(CustomerPlace place, PlaceRequest r)
    {
        var url = Check.Optional(r.GoogleMapsUrl, 1000, "Google Maps URL");
        // Only http(s): this value ends up as a clickable link in the UI, so "javascript:" must be rejected.
        if (url is not null && (!Uri.TryCreate(url, UriKind.Absolute, out var uri) ||
                                (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)))
            throw new BadRequestException("Google Maps URL must be a valid http(s) link.");

        if ((r.Lat is null) != (r.Lng is null))
            throw new BadRequestException("Provide both latitude and longitude, or neither.");
        if (r.Lat is { } lat && (lat < -90m || lat > 90m))
            throw new BadRequestException("Latitude must be between -90 and 90.");
        if (r.Lng is { } lng && (lng < -180m || lng > 180m))
            throw new BadRequestException("Longitude must be between -180 and 180.");

        place.PlaceName = Check.Required(r.PlaceName, 500, "Place name");
        place.GoogleMapsUrl = url;
        place.Label = Check.Optional(r.Label, 200, "Label");
        place.Lat = r.Lat;
        place.Lng = r.Lng;
        place.IsDefault = r.IsDefault;
    }

    private static void SetDefault(IEnumerable<CustomerPlace> places, CustomerPlace chosen)
    {
        foreach (var p in places) p.IsDefault = p == chosen;
    }

    private static void EnsureOneDefault(IEnumerable<CustomerPlace> places)
    {
        var list = places.ToList();
        if (list.Count > 0 && !list.Any(p => p.IsDefault)) list[0].IsDefault = true;
    }
}