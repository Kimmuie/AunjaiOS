namespace AunjaiOS.Application.Teams;

public class TeamService : ITeamService
{
    private readonly IApplicationDbContext _db;
    private readonly ICurrentUser _currentUser;

    public TeamService(IApplicationDbContext db, ICurrentUser currentUser)
    {
        _db = db;
        _currentUser = currentUser;
    }

    // ------------------------------------------------------------ queries

    public async Task<IReadOnlyList<TeamDto>> ListAsync(CancellationToken ct) => await BuildAsync(null, ct);

    public async Task<TeamDto> GetAsync(Guid id, CancellationToken ct) =>
        (await BuildAsync(id, ct)).FirstOrDefault() ?? throw new NotFoundException("Team not found.");

    /// Four small queries, then assembled in memory. Simpler and faster than one giant join,
    /// because teams, members and equipment multiply each other's rows in a join.
    private async Task<List<TeamDto>> BuildAsync(Guid? onlyTeamId, CancellationToken ct)
    {
        var teamsQuery = _db.Teams.AsNoTracking();
        if (onlyTeamId is { } tid) teamsQuery = teamsQuery.Where(t => t.Id == tid);
        var teams = await teamsQuery.OrderBy(t => t.TeamName).ToListAsync(ct);
        var teamIds = teams.Select(t => t.Id).ToList();

        var members = await _db.TeamMembers.AsNoTracking()
            .Where(m => teamIds.Contains(m.TeamId))
            .Select(m => new
            {
                m.TeamId, m.Id, m.UserId, m.User.FullName, m.User.Phone, m.User.AvatarUrl,
                m.MemberRole, m.AbsentOn, m.CommissionPct
            })
            .ToListAsync(ct);

        var statuses = await _db.TeamEquipmentStatuses.AsNoTracking()
            .Where(s => teamIds.Contains(s.TeamId))
            .Select(s => new { s.TeamId, s.EquipmentItemId, s.Status })
            .ToListAsync(ct);

        var equipment = await _db.EquipmentItems.AsNoTracking()
            .OrderBy(e => e.CreatedAt).ThenBy(e => e.Id)
            .Select(e => new { e.Id, e.Name })
            .ToListAsync(ct);

        return teams.Select(t => new TeamDto(
            t.Id, t.TeamName, t.VehicleUsed,
            members.Where(m => m.TeamId == t.Id)
                   .OrderBy(m => m.MemberRole == MemberRole.Lead ? 0 : 1).ThenBy(m => m.FullName)   // lead first (the crown)
                   .Select(m => new TeamMemberDto(m.Id, m.UserId, m.FullName, m.Phone, m.AvatarUrl,
                                                  m.MemberRole, TeamMember.StatusFrom(m.AbsentOn), m.CommissionPct))
                   .ToList(),
            equipment.Select(e => new TeamEquipmentDto(
                          e.Id, e.Name,
                          statuses.FirstOrDefault(s => s.TeamId == t.Id && s.EquipmentItemId == e.Id)?.Status
                              ?? EquipmentStatus.None))   // no saved status = "ไม่มี"
                     .ToList()))
            .ToList();
    }

    // ------------------------------------------------------------ team commands

    public async Task<TeamDto> CreateAsync(TeamRequest r, CancellationToken ct)
    {
        var name = Check.Required(r.TeamName, 100, "Team name");
        var vehicle = Check.Optional(r.VehicleUsed, 200, "Vehicle");
        await EnsureTeamNameFreeAsync(name, null, ct);

        var team = new Team { TeamName = name, VehicleUsed = vehicle };
        _db.Teams.Add(team);
        await _db.SaveChangesAsync(ct);
        return await GetAsync(team.Id, ct);
    }

    public async Task<TeamDto> UpdateAsync(Guid id, TeamRequest r, CancellationToken ct)
    {
        var team = await FindTeamAsync(id, ct);

        var name = Check.Required(r.TeamName, 100, "Team name");
        var vehicle = Check.Optional(r.VehicleUsed, 200, "Vehicle");
        await EnsureTeamNameFreeAsync(name, id, ct);

        team.TeamName = name;
        team.VehicleUsed = vehicle;
        await _db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var team = await FindTeamAsync(id, ct);

        var members = await _db.TeamMembers.Where(m => m.TeamId == id).ToListAsync(ct);
            _db.TeamMembers.RemoveRange(members);   // soft delete
        if (await _db.Jobs.AnyAsync(j => j.TeamId == id, ct))
            throw new ConflictException("This team has service jobs and cannot be deleted.");

        var statuses = await _db.TeamEquipmentStatuses.Where(s => s.TeamId == id).ToListAsync(ct);
        _db.TeamEquipmentStatuses.RemoveRange(statuses);
        _db.Teams.Remove(team);   // soft delete

        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ member commands

    public async Task<TeamMemberDto> AddMemberAsync(Guid teamId, AddMemberRequest r, CancellationToken ct)
    {
        await FindTeamAsync(teamId, ct);   // 404 if the team doesn't exist

        if (!Enum.IsDefined(r.MemberRole)) throw new BadRequestException("Member role is not valid.");
        var pct = Check.InRange(r.CommissionPct ?? 0m, 0m, 100m, "Commission percentage");

        var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == r.UserId, ct)
                   ?? throw new NotFoundException("User not found.");
        if (user.Role != UserRole.Technician)
            throw new BadRequestException("Only users with the Technician role can join a team.");
        if (await _db.TeamMembers.AnyAsync(m => m.TeamId == teamId && m.UserId == r.UserId, ct))
            throw new ConflictException("This technician is already in this team.");

        if (r.MemberRole == MemberRole.Lead) await DemoteOtherLeadsAsync(teamId, null, ct);

        var member = new TeamMember
        {
            TeamId = teamId,
            UserId = r.UserId,
            MemberRole = r.MemberRole,
            CommissionPct = pct,
            CommissionUpdatedByUserId = r.CommissionPct is null ? null : _currentUser.UserId
        };
        _db.TeamMembers.Add(member);   // explicit Add: this row is NEW
        await _db.SaveChangesAsync(ct);
        return await GetMemberAsync(member.Id, ct);
    }

    public async Task<TeamMemberDto> UpdateMemberAsync(Guid teamId, Guid memberId, UpdateMemberRequest r, CancellationToken ct)
    {
        var member = await FindMemberAsync(teamId, memberId, ct);

        if (!Enum.IsDefined(r.MemberRole)) throw new BadRequestException("Member role is not valid.");
        if (!Enum.IsDefined(r.Status)) throw new BadRequestException("Member status is not valid.");

        if (r.MemberRole == MemberRole.Lead) await DemoteOtherLeadsAsync(teamId, member.Id, ct);

        member.MemberRole = r.MemberRole;
        member.Status = r.Status;
        await _db.SaveChangesAsync(ct);
        return await GetMemberAsync(member.Id, ct);
    }

    public async Task<TeamMemberDto> SetCommissionAsync(Guid teamId, Guid memberId, decimal commissionPct, CancellationToken ct)
    {
        var member = await FindMemberAsync(teamId, memberId, ct);

        member.CommissionPct = Check.InRange(commissionPct, 0m, 100m, "Commission percentage");
        member.CommissionUpdatedByUserId = _currentUser.UserId;   // audit: who changed it

        await _db.SaveChangesAsync(ct);
        return await GetMemberAsync(member.Id, ct);
    }

    public async Task RemoveMemberAsync(Guid teamId, Guid memberId, CancellationToken ct)
    {
        var member = await FindMemberAsync(teamId, memberId, ct);
        _db.TeamMembers.Remove(member);   // soft delete
        await _db.SaveChangesAsync(ct);
    }

    // ------------------------------------------------------------ equipment status

    public async Task<TeamEquipmentDto> SetEquipmentStatusAsync(
        Guid teamId, Guid equipmentItemId, EquipmentStatus status, CancellationToken ct)
    {
        if (!Enum.IsDefined(status)) throw new BadRequestException("Equipment status is not valid.");

        await FindTeamAsync(teamId, ct);
        var item = await _db.EquipmentItems.AsNoTracking().FirstOrDefaultAsync(e => e.Id == equipmentItemId, ct)
                   ?? throw new NotFoundException("Equipment item not found.");

        // "Upsert": update the saved status if there is one, otherwise create it.
        var row = await _db.TeamEquipmentStatuses
            .FirstOrDefaultAsync(s => s.TeamId == teamId && s.EquipmentItemId == equipmentItemId, ct);

        if (row is null)
        {
            row = new TeamEquipmentStatus { TeamId = teamId, EquipmentItemId = equipmentItemId, Status = status };
            _db.TeamEquipmentStatuses.Add(row);
        }
        else
        {
            row.Status = status;
        }

        await _db.SaveChangesAsync(ct);
        return new TeamEquipmentDto(item.Id, item.Name, row.Status);
    }

    // ------------------------------------------------------------ helpers

    private async Task<Team> FindTeamAsync(Guid id, CancellationToken ct) =>
        await _db.Teams.FirstOrDefaultAsync(t => t.Id == id, ct)
        ?? throw new NotFoundException("Team not found.");

    private async Task<TeamMember> FindMemberAsync(Guid teamId, Guid memberId, CancellationToken ct) =>
        await _db.TeamMembers.FirstOrDefaultAsync(m => m.Id == memberId && m.TeamId == teamId, ct)
        ?? throw new NotFoundException("Team member not found.");

    private async Task<TeamMemberDto> GetMemberAsync(Guid memberId, CancellationToken ct)
    {
        var m = await _db.TeamMembers.AsNoTracking().Where(x => x.Id == memberId)
            .Select(x => new
            {
                x.Id, x.UserId, x.User.FullName, x.User.Phone, x.User.AvatarUrl,
                x.MemberRole, x.AbsentOn, x.CommissionPct
            })
            .FirstAsync(ct);

        return new TeamMemberDto(m.Id, m.UserId, m.FullName, m.Phone, m.AvatarUrl, m.MemberRole,
            TeamMember.StatusFrom(m.AbsentOn), m.CommissionPct);
    }

    /// A team has one lead: making someone lead turns the previous lead back into a normal technician.
    private async Task DemoteOtherLeadsAsync(Guid teamId, Guid? exceptMemberId, CancellationToken ct)
    {
        var leads = await _db.TeamMembers
            .Where(m => m.TeamId == teamId && m.MemberRole == MemberRole.Lead && m.Id != exceptMemberId)
            .ToListAsync(ct);
        foreach (var lead in leads) lead.MemberRole = MemberRole.Tech;
    }

    private async Task EnsureTeamNameFreeAsync(string name, Guid? exceptId, CancellationToken ct)
    {
        var lower = name.ToLower();
        if (await _db.Teams.AnyAsync(t => t.TeamName.ToLower() == lower && t.Id != exceptId, ct))
            throw new ConflictException("A team with this name already exists.");
    }
}