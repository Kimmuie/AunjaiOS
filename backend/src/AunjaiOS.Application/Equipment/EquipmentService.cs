namespace AunjaiOS.Application.Equipment;

public class EquipmentService : IEquipmentService
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public EquipmentService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<IReadOnlyList<EquipmentItemDto>> ListAsync(CancellationToken ct) =>
        await _db.EquipmentItems.AsNoTracking()
            .OrderBy(e => e.CreatedAt).ThenBy(e => e.Id)
            .Select(e => new EquipmentItemDto(e.Id, e.Name))
            .ToListAsync(ct);

    public async Task<EquipmentItemDto> CreateAsync(EquipmentRequest r, CancellationToken ct)
    {
        var name = Check.Required(r.Name, 200, "Name");
        await EnsureNameFreeAsync(name, null, ct);

        var item = new EquipmentItem { Name = name, CreatedByUserId = _currentUser.UserId };
        _db.EquipmentItems.Add(item);
        await _db.SaveChangesAsync(ct);
        return new EquipmentItemDto(item.Id, item.Name);
    }

    public async Task<EquipmentItemDto> UpdateAsync(Guid id, EquipmentRequest r, CancellationToken ct)
    {
        var item = await _db.EquipmentItems.FirstOrDefaultAsync(e => e.Id == id, ct)
                   ?? throw new NotFoundException("Equipment item not found.");

        var name = Check.Required(r.Name, 200, "Name");
        await EnsureNameFreeAsync(name, id, ct);

        item.Name = name;
        await _db.SaveChangesAsync(ct);
        return new EquipmentItemDto(item.Id, item.Name);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var item = await _db.EquipmentItems.FirstOrDefaultAsync(e => e.Id == id, ct)
                   ?? throw new NotFoundException("Equipment item not found.");

        // Remove the per-team statuses of this item too, so no orphan rows are left behind.
        var statuses = await _db.TeamEquipmentStatuses.Where(s => s.EquipmentItemId == id).ToListAsync(ct);
        _db.TeamEquipmentStatuses.RemoveRange(statuses);
        _db.EquipmentItems.Remove(item);   // soft delete

        await _db.SaveChangesAsync(ct);
    }

    private async Task EnsureNameFreeAsync(string name, Guid? exceptId, CancellationToken ct)
    {
        var lower = name.ToLower();
        if (await _db.EquipmentItems.AnyAsync(e => e.Name.ToLower() == lower && e.Id != exceptId, ct))
            throw new ConflictException("An equipment item with this name already exists.");
    }
}