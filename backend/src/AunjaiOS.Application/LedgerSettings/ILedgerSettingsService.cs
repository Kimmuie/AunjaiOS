namespace AunjaiOS.Application.LedgerSettings;

public interface ILedgerSettingsService
{
    Task<IReadOnlyList<LedgerCategoryDto>> ListCategoriesAsync(CancellationToken ct);
    Task<LedgerCategoryDto> CreateCategoryAsync(LedgerCategoryRequest request, CancellationToken ct);
    Task<LedgerCategoryDto> UpdateCategoryAsync(Guid id, LedgerCategoryRequest request, CancellationToken ct);
    Task DeleteCategoryAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<LedgerItemDto>> ListItemsAsync(Guid? categoryId, CancellationToken ct);
    Task<LedgerItemDto> CreateItemAsync(LedgerItemRequest request, CancellationToken ct);
    Task<LedgerItemDto> UpdateItemAsync(Guid id, LedgerItemRequest request, CancellationToken ct);
    Task DeleteItemAsync(Guid id, CancellationToken ct);
}