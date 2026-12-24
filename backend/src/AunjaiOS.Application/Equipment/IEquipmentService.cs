namespace AunjaiOS.Application.Equipment;

public interface IEquipmentService
{
    Task<IReadOnlyList<EquipmentItemDto>> ListAsync(CancellationToken ct);
    Task<EquipmentItemDto> CreateAsync(EquipmentRequest request, CancellationToken ct);
    Task<EquipmentItemDto> UpdateAsync(Guid id, EquipmentRequest request, CancellationToken ct);
    Task DeleteAsync(Guid id, CancellationToken ct);
}