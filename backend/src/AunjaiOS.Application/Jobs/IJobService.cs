namespace AunjaiOS.Application.Jobs;

public interface IJobService
{
    /// Changes whenever a job the user can see is added, changed or removed.
    Task<string> VersionAsync(CancellationToken ct);
    Task<PagedResult<JobListDto>> ListAsync(JobQuery query, CancellationToken ct);
    Task<JobDetailDto> GetAsync(Guid id, CancellationToken ct);

    Task<IReadOnlyList<PriceServiceDto>> PriceListAsync(CancellationToken ct);

    Task<NextJobNumberDto> PreviewNumberAsync(DateOnly date, CancellationToken ct);      // admin/owner

    Task<JobDetailDto> CreateAsync(JobRequest request, CancellationToken ct);              // admin/owner
    Task<JobDetailDto> UpdateAsync(Guid id, JobRequest request, CancellationToken ct);     // admin/owner

    Task DeactivateAsync(Guid id, CancellationToken ct);                                  // admin/owner

    Task<JobDetailDto> SaveWorkAsync(Guid id, JobWorkRequest request, CancellationToken ct);   // lead + admin
    Task<JobDetailDto> SetStatusAsync(Guid id, JobStatus status, CancellationToken ct);        // lead + admin
}