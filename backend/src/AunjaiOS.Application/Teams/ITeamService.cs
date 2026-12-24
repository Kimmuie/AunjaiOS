namespace AunjaiOS.Application.Teams;

public interface ITeamService
{
    Task<IReadOnlyList<TeamDto>> ListAsync(CancellationToken ct);
    Task<TeamDto> GetAsync(Guid id, CancellationToken ct);
    Task<TeamDto> CreateAsync(TeamRequest request, CancellationToken ct);
    Task<TeamDto> UpdateAsync(Guid id, TeamRequest request, CancellationToken ct);
    Task DeleteAsync(Guid id, CancellationToken ct);

    Task<TeamMemberDto> AddMemberAsync(Guid teamId, AddMemberRequest request, CancellationToken ct);
    Task<TeamMemberDto> UpdateMemberAsync(Guid teamId, Guid memberId, UpdateMemberRequest request, CancellationToken ct);
    Task<TeamMemberDto> SetCommissionAsync(Guid teamId, Guid memberId, decimal commissionPct, CancellationToken ct);
    Task RemoveMemberAsync(Guid teamId, Guid memberId, CancellationToken ct);

    Task<TeamEquipmentDto> SetEquipmentStatusAsync(Guid teamId, Guid equipmentItemId, EquipmentStatus status, CancellationToken ct);
}