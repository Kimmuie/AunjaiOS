namespace AunjaiOS.Application.Catalog;

public interface ICatalogService
{
    Task<CatalogMatrixDto> GetMatrixAsync(bool includeInactive, CancellationToken ct);
    Task<ServiceDto> GetServiceAsync(Guid id, CancellationToken ct);
    Task<ServiceDto> CreateServiceAsync(ServiceRequest request, CancellationToken ct);
    Task<ServiceDto> UpdateServiceAsync(Guid id, ServiceRequest request, CancellationToken ct);
    Task DeleteServiceAsync(Guid id, CancellationToken ct);

    Task<TierCellDto> UpsertTierAsync(Guid serviceId, ServiceTierType tierType, TierRequest request, CancellationToken ct);
    Task DeleteTierAsync(Guid serviceId, ServiceTierType tierType, CancellationToken ct);
    Task<TierRuleDto> SetRuleAsync(ServiceTierType tierType, TierRuleRequest request, CancellationToken ct);
}