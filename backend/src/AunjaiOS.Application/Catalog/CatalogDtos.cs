namespace AunjaiOS.Application.Catalog;

public record TierCellDto(Guid Id, ServiceTierType TierType, decimal? Price, bool IsCustomPrice,
                          CommissionType CommissionType, decimal CommissionValue,
                          int? WarrantyMonths, int? ServiceScheduleMonths);

public record ServiceDto(Guid Id, string Code, string Name, AcType AcType, int? BtuMin, int? BtuMax,
                         bool IsActive, IReadOnlyList<TierCellDto> Tiers);

/// One per column: the three header rows of your pricing table.
public record TierRuleDto(ServiceTierType TierType, CommissionType CommissionType, decimal CommissionValue,
                          int? WarrantyMonths, int? ServiceScheduleMonths, bool IsUniform);

public record CatalogMatrixDto(IReadOnlyList<TierRuleDto> Rules, IReadOnlyList<ServiceDto> Services);

// ---- Requests ----
public record ServiceRequest(string Code, string Name, AcType AcType, int? BtuMin, int? BtuMax, bool IsActive = true);
public record TierRuleRequest(CommissionType CommissionType, decimal CommissionValue,
                              int? WarrantyMonths, int? ServiceScheduleMonths);
public record TierRequest(decimal? Price, bool IsCustomPrice, TierRuleRequest? Rule);