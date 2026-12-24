namespace AunjaiOS.Application.Jobs;

// DTO = the shape of JSON going in and out. Entities are never sent to clients directly.

// ---------------------------------------------------------------- requests

/// One service/AC row. Id = null means "new row".
/// UnitPrice is for admin/owner only; the server looks the price up from the catalog.
public record JobItemInput(
    Guid? Id, ServiceTierType ItemType, AcType AcType, int? Btu, int Qty,
    string? Brand, string? Model, string? Note, decimal? UnitPrice = null);

/// One extra charge row. Id = null means "new row".
public record ExtraChargeInput(Guid? Id, string Description, decimal UnitPrice, int Qty, string? Note);

/// The whole edit screen, saved in one go. A row that is missing from the list gets removed.
public record JobWorkRequest(List<JobItemInput>? Items, List<ExtraChargeInput>? ExtraCharges);

/// Admin/owner: booking details.
public record JobRequest(
    Guid CustomerId, Guid? PlaceId, Guid? TeamId, DateOnly ScheduledDate,
    TimeOnly ScheduledStart, TimeOnly ScheduledEnd, bool Finalize);

public record SetJobStatusRequest(JobStatus Status);

public class JobQuery : PagedQuery
{
    public DateOnly? Date { get; set; }       // the "นัดหมาย" filter
    public JobStatus? Status { get; set; }    // the "สถานะ" filter
}

// ---------------------------------------------------------------- responses

public record JobSummaryItemDto(ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty);

public record JobListDto(
    Guid Id, string? JobNumber, string CustomerName, string? PlaceName, string? GoogleMapsUrl,
    DateOnly ScheduledDate, TimeOnly ScheduledStart, TimeOnly ScheduledEnd,
    JobStatus Status, DraftStatus DraftStatus, decimal TotalAmount,
    IReadOnlyList<JobSummaryItemDto> Items);

public record JobItemDto(
    Guid Id, ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty, string? Brand, string? Model,
    string? Note, decimal UnitPrice, decimal LineTotal, bool NeedsPrice);

public record JobAdjustmentDto(
    Guid Id, AdjustmentType AdjType, string Description, decimal UnitPrice, int Qty, decimal Amount, string? Note);

public record JobDetailDto(
    Guid Id, string? JobNumber, Guid CustomerId, string CustomerName, string CustomerPhone,
    Guid? PlaceId, string? PlaceName, string? GoogleMapsUrl, decimal? Lat, decimal? Lng,
    Guid? TeamId, string? TeamName,
    DateOnly ScheduledDate, TimeOnly ScheduledStart, TimeOnly ScheduledEnd,
    JobStatus Status, DraftStatus DraftStatus,
    decimal TotalAmount, decimal DepositAmount, decimal BalanceDue,
    bool CanChangeStatus, bool CanEditWork,       // so the UI knows which buttons to show
    IReadOnlyList<JobItemDto> Items, IReadOnlyList<JobAdjustmentDto> Adjustments);
