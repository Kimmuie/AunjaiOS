namespace AunjaiOS.Application.Customers;

public interface ICustomerService
{
    Task<PagedResult<CustomerDto>> ListAsync(CustomerQuery query, CancellationToken ct);
    Task<CustomerStatsDto> StatsAsync(CancellationToken ct);
    Task<CustomerDto> GetAsync(Guid id, CancellationToken ct);
    Task<CustomerDto> CreateAsync(CustomerRequest request, CancellationToken ct);
    Task<CustomerDto> UpdateAsync(Guid id, CustomerRequest request, CancellationToken ct);
    Task DeleteAsync(Guid id, CancellationToken ct);

    Task<PlaceDto> AddPlaceAsync(Guid customerId, PlaceRequest request, CancellationToken ct);
    Task<PlaceDto> UpdatePlaceAsync(Guid customerId, Guid placeId, PlaceRequest request, CancellationToken ct);
    Task DeletePlaceAsync(Guid customerId, Guid placeId, CancellationToken ct);
}