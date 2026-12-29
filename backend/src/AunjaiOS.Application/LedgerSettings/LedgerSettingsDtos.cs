namespace AunjaiOS.Application.LedgerSettings;

public record LedgerCategoryDto(Guid Id, string Name, int ItemCount, string Color);
public record LedgerItemDto(Guid Id, string Name, Guid CategoryId, string CategoryName);

public record LedgerCategoryRequest(string Name, string? Color);
public record LedgerItemRequest(string Name, Guid CategoryId);