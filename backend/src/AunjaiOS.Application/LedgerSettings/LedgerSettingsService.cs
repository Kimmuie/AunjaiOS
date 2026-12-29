namespace AunjaiOS.Application.LedgerSettings;

public class LedgerSettingsService : ILedgerSettingsService
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public LedgerSettingsService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // ------------------------------------------------------------ categories

    public async Task<IReadOnlyList<LedgerCategoryDto>> ListCategoriesAsync(CancellationToken ct) =>
        await _db.LedgerCategories.AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new LedgerCategoryDto(c.Id, c.Name, _db.LedgerItems.Count(i => i.CategoryId == c.Id), c.Color))
            .ToListAsync(ct);

    public async Task<LedgerCategoryDto> CreateCategoryAsync(LedgerCategoryRequest r, CancellationToken ct)
    {
        var name = Check.Required(r.Name, 100, "Category name");
        await EnsureCategoryNameFreeAsync(name, null, ct);

        var category = new LedgerCategory { Name = name, Color = CheckColor(r.Color), UpdatedByUserId = _currentUser.UserId };
        _db.LedgerCategories.Add(category);
        await _db.SaveChangesAsync(ct);
        return new LedgerCategoryDto(category.Id, category.Name, 0, category.Color);
    }

    public async Task<LedgerCategoryDto> UpdateCategoryAsync(Guid id, LedgerCategoryRequest r, CancellationToken ct)
    {
        var category = await FindCategoryAsync(id, ct);
        var name = Check.Required(r.Name, 100, "Category name");
        await EnsureCategoryNameFreeAsync(name, id, ct);

        category.Name = name;
        category.Color = CheckColor(r.Color);
        category.UpdatedByUserId = _currentUser.UserId;
        await _db.SaveChangesAsync(ct);

        var count = await _db.LedgerItems.CountAsync(i => i.CategoryId == id, ct);
        return new LedgerCategoryDto(id, category.Name, count, category.Color);
    }

    public async Task DeleteCategoryAsync(Guid id, CancellationToken ct)
    {
        var category = await FindCategoryAsync(id, ct);

        if (await _db.LedgerItems.AnyAsync(i => i.CategoryId == id, ct))
            throw new ConflictException("Delete or move this category's items first.");
        if (await _db.LedgerEntries.AnyAsync(e => e.LedgerCategoryId == id, ct))
            throw new ConflictException("This category is used by ledger entries and cannot be deleted.");

        _db.LedgerCategories.Remove(category);
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ items

    public async Task<IReadOnlyList<LedgerItemDto>> ListItemsAsync(Guid? categoryId, CancellationToken ct)
    {
        var query = _db.LedgerItems.AsNoTracking();
        if (categoryId is { } cid) query = query.Where(i => i.CategoryId == cid);

        return await query
            .OrderBy(i => i.Category.Name).ThenBy(i => i.Name)
            .Select(i => new LedgerItemDto(i.Id, i.Name, i.CategoryId, i.Category.Name))
            .ToListAsync(ct);
    }

    public async Task<LedgerItemDto> CreateItemAsync(LedgerItemRequest r, CancellationToken ct)
    {
        var name = Check.Required(r.Name, 200, "Item name");
        var category = await FindCategoryAsync(r.CategoryId, ct);
        await EnsureItemNameFreeAsync(name, category.Id, null, ct);

        var item = new LedgerItem { Name = name, CategoryId = category.Id, UpdatedByUserId = _currentUser.UserId };
        _db.LedgerItems.Add(item);
        await _db.SaveChangesAsync(ct);
        return new LedgerItemDto(item.Id, item.Name, category.Id, category.Name);
    }

    public async Task<LedgerItemDto> UpdateItemAsync(Guid id, LedgerItemRequest r, CancellationToken ct)
    {
        var item = await _db.LedgerItems.FirstOrDefaultAsync(i => i.Id == id, ct)
                   ?? throw new NotFoundException("Ledger item not found.");

        var name = Check.Required(r.Name, 200, "Item name");
        var category = await FindCategoryAsync(r.CategoryId, ct);

        if (category.Id != item.CategoryId && await _db.LedgerEntries.AnyAsync(e => e.LedgerItemId == id, ct))
            throw new ConflictException("This item has ledger entries, so it cannot move to another category.");

        await EnsureItemNameFreeAsync(name, category.Id, id, ct);

        item.Name = name;
        item.CategoryId = category.Id;
        item.UpdatedByUserId = _currentUser.UserId;
        await _db.SaveChangesAsync(ct);
        return new LedgerItemDto(item.Id, item.Name, category.Id, category.Name);
    }

    public async Task DeleteItemAsync(Guid id, CancellationToken ct)
    {
        var item = await _db.LedgerItems.FirstOrDefaultAsync(i => i.Id == id, ct)
                   ?? throw new NotFoundException("Ledger item not found.");

        if (await _db.LedgerEntries.AnyAsync(e => e.LedgerItemId == id, ct))
            throw new ConflictException("This item is used by ledger entries and cannot be deleted.");

        _db.LedgerItems.Remove(item);
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ helpers

    private async Task<LedgerCategory> FindCategoryAsync(Guid id, CancellationToken ct) =>
        await _db.LedgerCategories.FirstOrDefaultAsync(c => c.Id == id, ct)
        ?? throw new NotFoundException("Ledger category not found.");

    private async Task EnsureCategoryNameFreeAsync(string name, Guid? exceptId, CancellationToken ct)
    {
        var lower = name.ToLower();
        if (await _db.LedgerCategories.AnyAsync(c => c.Name.ToLower() == lower && c.Id != exceptId, ct))
            throw new ConflictException("A category with this name already exists.");
    }

    private async Task EnsureItemNameFreeAsync(string name, Guid categoryId, Guid? exceptId, CancellationToken ct)
    {
        var lower = name.ToLower();
        if (await _db.LedgerItems.AnyAsync(i => i.CategoryId == categoryId && i.Name.ToLower() == lower && i.Id != exceptId, ct))
            throw new ConflictException("This category already has an item with this name.");
    }

    private static string CheckColor(string? color) => color switch
    {
        null or "" => "Gray",
        "Gray" or "Red" or "Yellow" or "Green" => color,
        _ => throw new BadRequestException("Color must be Gray, Red, Yellow or Green.")
    };

    private static void EnsureNotSystem(string name)
    {
        if (name is "ค่าพนักงาน" or "ค่าบริการ")
            throw new ConflictException("This system category cannot be changed or removed.");
    }
}