namespace AunjaiOS.Application.Teams;

public record MyTeamMemberDto(Guid UserId, string Name, string Phone, string? AvatarUrl,
                              MemberRole MemberRole, MemberStatus Status, bool IsMe);
public record MyTeamDto(Guid Id, string TeamName, string? VehicleUsed, bool IsLead, DateTime? StockUpdatedAt,
                        IReadOnlyList<MyTeamMemberDto> Members, IReadOnlyList<TeamEquipmentDto> Equipment);
public record MyTeamsDto(string? OwnerPhone, IReadOnlyList<MyTeamDto> Teams);

public record StockLine(Guid EquipmentItemId, EquipmentStatus Status);
public record SaveStockRequest(IReadOnlyList<StockLine> Items);

public interface IMyTeamService
{
    Task<MyTeamsDto> GetAsync(CancellationToken ct);
    Task SaveStockAsync(Guid teamId, SaveStockRequest request, CancellationToken ct);
}

/// What a technician may see and do: only their own teams, and only the leader changes the stock.
public class MyTeamService : IMyTeamService
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public MyTeamService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    public async Task<MyTeamsDto> GetAsync(CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var mine = await _db.TeamMembers.AsNoTracking().Where(m => m.UserId == userId).ToListAsync(ct);
        var teamIds = mine.Select(m => m.TeamId).ToList();

        var teams = await _db.Teams.AsNoTracking().Where(t => teamIds.Contains(t.Id)).OrderBy(t => t.TeamName).ToListAsync(ct);
        var members = await _db.TeamMembers.AsNoTracking()
            .Where(m => teamIds.Contains(m.TeamId))
            .Select(m => new { m.TeamId, m.UserId, m.User.FullName, m.User.Nickname, m.User.Phone, m.User.AvatarUrl, m.MemberRole, m.AbsentOn })
            .ToListAsync(ct);
        var statuses = await _db.TeamEquipmentStatuses.AsNoTracking().Where(s => teamIds.Contains(s.TeamId)).ToListAsync(ct);
        var equipment = await _db.EquipmentItems.AsNoTracking().OrderBy(e => e.CreatedAt).ThenBy(e => e.Id).ToListAsync(ct);
        var owner = await _db.Users.AsNoTracking().Where(u => u.Role == UserRole.Owner).OrderBy(u => u.CreatedAt).FirstOrDefaultAsync(ct);

        return new MyTeamsDto(owner?.Phone, teams.Select(t =>
        {
            var rows = statuses.Where(s => s.TeamId == t.Id).ToList();
            return new MyTeamDto(
                t.Id, t.TeamName, t.VehicleUsed,
                mine.Any(m => m.TeamId == t.Id && m.MemberRole == MemberRole.Lead),
                rows.Count == 0 ? null : rows.Max(s => s.UpdatedAt ?? s.CreatedAt),
                members.Where(m => m.TeamId == t.Id)
                    .OrderBy(m => m.MemberRole == MemberRole.Lead ? 0 : 1).ThenBy(m => m.FullName)
                    .Select(m => new MyTeamMemberDto(m.UserId, string.IsNullOrWhiteSpace(m.Nickname) ? m.FullName : m.Nickname,
                        m.Phone, m.AvatarUrl, m.MemberRole, TeamMember.StatusFrom(m.AbsentOn), m.UserId == userId))
                    .ToList(),
                equipment.Select(e => new TeamEquipmentDto(e.Id, e.Name,
                        rows.FirstOrDefault(s => s.EquipmentItemId == e.Id)?.Status ?? EquipmentStatus.None))
                    .ToList());
        }).ToList());
    }

    public async Task SaveStockAsync(Guid teamId, SaveStockRequest request, CancellationToken ct)
    {
        var userId = _currentUser.UserId;
        var isLead = await _db.TeamMembers.AnyAsync(
            m => m.TeamId == teamId && m.UserId == userId && m.MemberRole == MemberRole.Lead, ct);
        if (!isLead) throw new ForbiddenException("Only the team leader can edit the stock.");
        if (!await _db.Teams.AnyAsync(t => t.Id == teamId, ct)) throw new NotFoundException("Team not found.");

        var items = request.Items ?? [];
        if (items.Any(i => !Enum.IsDefined(i.Status))) throw new BadRequestException("Equipment status is not valid.");
        var known = await _db.EquipmentItems.AsNoTracking().Select(e => e.Id).ToListAsync(ct);
        var rows = await _db.TeamEquipmentStatuses.Where(s => s.TeamId == teamId).ToListAsync(ct);

        foreach (var line in items.Where(i => known.Contains(i.EquipmentItemId)).DistinctBy(i => i.EquipmentItemId))
        {
            var row = rows.FirstOrDefault(s => s.EquipmentItemId == line.EquipmentItemId);
            if (row is null)
                _db.TeamEquipmentStatuses.Add(new TeamEquipmentStatus { TeamId = teamId, EquipmentItemId = line.EquipmentItemId, Status = line.Status });
            else
            {
                row.Status = line.Status;
                row.UpdatedAt = DateTime.UtcNow;   // counted again, even if nothing changed
            }
        }
        await _db.SaveChangesAsync(ct);
    }
}
