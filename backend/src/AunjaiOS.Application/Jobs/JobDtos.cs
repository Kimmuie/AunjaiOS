using AunjaiOS.Application.Promotions;

namespace AunjaiOS.Application.Jobs;

// DTO = the shape of JSON going in and out. Entities are never sent to clients directly.

// ---------------------------------------------------------------- requests

/// One service/AC row. Id = null means "new row".
/// UnitPrice is for admin/owner only; the server looks the price up from the catalog.
public record JobItemInput(
    Guid? Id, ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty,
    string? Brand, string? Model, string? Note, decimal? UnitPrice = null);

/// One extra charge row. Id = null means "new row".
public record ExtraChargeInput(Guid? Id, string Description, decimal UnitPrice, int Qty, string? Note,
    AdjustmentType Type = AdjustmentType.ExtraCharge);   // Discount and Deposit: admin/owner only

/// The whole edit screen, saved in one go. A row that is missing from the list gets removed.
public record JobWorkRequest(List<JobItemInput>? Items, List<ExtraChargeInput>? ExtraCharges);

/// Admin/owner: booking details.
public record JobRequest(
    Guid CustomerId, Guid? PlaceId, Guid? TeamId, DateOnly ScheduledDate,
    string? TimeSlot, bool Finalize);   // TimeSlot is free text, e.g. "10:00 - 12:00 น."

/// The number the next finalized job would get. Nothing is reserved.
public record NextJobNumberDto(string JobNumber);

public record SetJobStatusRequest(JobStatus Status);

public record PriceTierDto(ServiceTierType TierType, decimal? Price);
public record PriceServiceDto(AcType AcType, int? BtuMin, int? BtuMax, bool IsActive, IReadOnlyList<PriceTierDto> Tiers);

public class JobQuery : PagedQuery
{
    public DateOnly? Date { get; set; }       // the "นัดหมาย" filter
    public JobStatus? Status { get; set; }    // the "สถานะ" filter
}

// ---------------------------------------------------------------- responses

public record JobSummaryItemDto(ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty);

public record JobListDto(
    Guid Id, string? JobNumber, string CustomerName, string? PlaceName, string? GoogleMapsUrl,
    DateOnly ScheduledDate, string? TimeSlot,
    JobStatus Status, DraftStatus DraftStatus, decimal TotalAmount,
    IReadOnlyList<JobSummaryItemDto> Items, string CustomerPhone, string? TeamName,
    IReadOnlyList<JobSummaryAdjustmentDto> Adjustments, string? LineId, string? Facebook, string CustomerCode)
{
    public IReadOnlyList<WarrantyDto> Warranties { get; init; } = [];
    // public int? ScheduleMonths { get; init; }        // null = no repeat service
    public DateOnly? NextServiceDate { get; init; }  // only once the job is completed
    public IReadOnlyList<JobChangeDto> Changes { get; init; } = [];   // edits by a team leader
}

public record JobSummaryAdjustmentDto(AdjustmentType AdjType, string Description, int Qty, decimal Amount);

public record JobItemDto(
    Guid Id, ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty, string? Brand, string? Model,
    string? Note, decimal UnitPrice, decimal LineTotal, bool NeedsPrice);

public record JobAdjustmentDto(
    Guid Id, AdjustmentType AdjType, string Description, decimal UnitPrice, int Qty, decimal Amount, string? Note);

public record JobDetailDto(
    Guid Id, string? JobNumber, Guid CustomerId, string CustomerName, string CustomerPhone,
    Guid? PlaceId, string? PlaceName, string? GoogleMapsUrl, decimal? Lat, decimal? Lng,
    Guid? TeamId, string? TeamName,
    DateOnly ScheduledDate, string? TimeSlot,
    JobStatus Status, DraftStatus DraftStatus,
    decimal TotalAmount, decimal DepositAmount, decimal BalanceDue,
    bool CanChangeStatus, bool CanEditWork,       // so the UI knows which buttons to show
    IReadOnlyList<JobItemDto> Items, IReadOnlyList<JobAdjustmentDto> Adjustments)
{
    public IReadOnlyList<PromotionDiscountDto> Promotions { get; init; } = [];   // automatic discounts
    public IReadOnlyList<JobChangeDto> Changes { get; init; } = [];   // edits by a team leader
}