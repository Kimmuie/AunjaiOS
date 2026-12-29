using System.Text.Json;

namespace AunjaiOS.Application.Jobs;

public record CrewMember(Guid UserId, bool Present);

/// Who was in the team, and at work, when a job was marked เสร็จสิ้น. Commission is split from this record,
/// so changing someone's status later does not move money on jobs already finished.
public static class CompletionCrew
{
    public static string Write(IEnumerable<CrewMember> crew) => JsonSerializer.Serialize(crew);
    public static async Task<string?> CaptureAsync(IApplicationDbContext db, Guid? teamId, CancellationToken ct)
    {
        if (teamId is null) return null;
        var members = await db.TeamMembers.AsNoTracking().Where(m => m.TeamId == teamId).ToListAsync(ct);
        return JsonSerializer.Serialize(members.Select(m => new CrewMember(m.UserId, m.Status == MemberStatus.Available)));
    }

    /// null = the job was finished before crews were recorded.
    public static List<CrewMember>? Read(string? json) =>
        json is null ? null : JsonSerializer.Deserialize<List<CrewMember>>(json);
}
