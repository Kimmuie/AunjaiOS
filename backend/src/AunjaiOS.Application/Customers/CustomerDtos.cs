namespace AunjaiOS.Application.Customers;

// ---- Responses ----
public record PlaceDto(Guid Id, string PlaceName, string? GoogleMapsUrl, string? Label,
                       decimal? Lat, decimal? Lng, bool IsDefault)
{
    public static PlaceDto From(CustomerPlace p) =>
        new(p.Id, p.PlaceName, p.GoogleMapsUrl, p.Label, p.Lat, p.Lng, p.IsDefault);
}

public record CustomerDto(Guid Id, string Code, string Name, CustomerType Type, string? TaxId,
                          string? CompanyAddress, string ContactPhone, string? LineId, string? Facebook,
                          string? Notes, int ServiceCount, IReadOnlyList<PlaceDto> Places)
{
    public DateOnly? NextServiceDate { get; init; }   // when this customer is next due
}

public record CustomerStatsDto(int TotalCustomers, int RepeatCustomers);

// ---- Requests ----
public record PlaceRequest(string PlaceName, string? GoogleMapsUrl, string? Label,
                           decimal? Lat, decimal? Lng, bool IsDefault);

/// Used for create AND update. Places are only accepted on create.
public record CustomerRequest(string Name, CustomerType Type, string ContactPhone, string? TaxId,
                              string? CompanyAddress, string? LineId, string? Facebook, string? Notes,
                              List<PlaceRequest>? Places);

// ---- List filter ----
public enum CustomerSort { CodeAsc, CodeDesc, NameAsc, NameDesc, Newest }

public class CustomerQuery : PagedQuery
{
    public string? Search { get; set; }                       // matches name, code, phone, LINE, Facebook
    public CustomerType? Type { get; set; }
    public CustomerSort Sort { get; set; } = CustomerSort.CodeAsc;
}