namespace AunjaiOS.Application.Jobs;

/// What the sidebar needs for the red dot on the service menu.
/// Problems = one key per job of that day marked มีปัญหา. Edits = one key per row a team leader changed.
/// A key changes when the job or row changes again, so the dot comes back.
public record JobAlertsDto(IReadOnlyList<string> Problems, IReadOnlyList<string> Edits);

public interface IJobAlertService
{
    Task<JobAlertsDto> GetAsync(DateOnly date, CancellationToken ct);
}

public class JobAlertService : IJobAlertService
{
    private readonly IApplicationDbContext _db;

    public JobAlertService(IApplicationDbContext db) => _db = db;

    public async Task<JobAlertsDto> GetAsync(DateOnly date, CancellationToken ct)
    {
        var problems = await _db.Jobs.AsNoTracking()
            .Where(j => j.ScheduledDate == date && j.Status == JobStatus.Problem && j.DraftStatus == DraftStatus.Finalized)
            .Select(j => new { j.Id, j.UpdatedAt, j.CreatedAt }).ToListAsync(ct);

        // IgnoreQueryFilters: a row the leader removed is soft-deleted but still counts as an edit.
        var items = await _db.JobItems.IgnoreQueryFilters().AsNoTracking()
            .Where(i => i.LeadChange != null)
            .Select(i => new { i.Id, i.JobId, i.UpdatedAt, i.CreatedAt }).ToListAsync(ct);
        var costs = await _db.JobCostAdjustments.IgnoreQueryFilters().AsNoTracking()
            .Where(a => a.LeadChange != null)
            .Select(a => new { a.Id, a.JobId, a.UpdatedAt, a.CreatedAt }).ToListAsync(ct);
        var rows = items.Concat(costs).ToList();

        // Deactivated jobs no longer count (the normal filter hides them here).
        var jobIds = rows.Select(r => r.JobId).Distinct().ToList();
        var alive = await _db.Jobs.Where(j => jobIds.Contains(j.Id)).Select(j => j.Id).ToListAsync(ct);

        return new JobAlertsDto(problems.Select(j => $"{j.Id}:{(j.UpdatedAt ?? j.CreatedAt).Ticks}").ToList(), rows
            .Where(r => alive.Contains(r.JobId))
            .Select(r => $"{r.Id}:{(r.UpdatedAt ?? r.CreatedAt).Ticks}")
            .ToList());
    }
}