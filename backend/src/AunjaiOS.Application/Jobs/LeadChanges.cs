using System.Text.Json;
using System.Text.Json.Serialization;

namespace AunjaiOS.Application.Jobs;

// What a team leader changed, so the office can see it ("ถูกแก้ไข").
// Each changed row keeps what it looked like BEFORE the leader touched it, as JSON in its LeadChange column.

public enum ChangeKind { Changed, Added, Removed }

public record ItemSnapshot(
    ServiceTierType ItemType, AcType? AcType, int? Btu, int Qty, string? Brand, string? Model, string? Note,
    decimal? UnitPrice = null)   // null on marks saved before leaders could type a price
{
    public static ItemSnapshot Of(JobItem i) => new(i.ItemType, i.AcType, i.Btu, i.Qty, i.Brand, i.Model, i.Note, i.UnitPrice);
}

public record CostSnapshot(string Description, decimal UnitPrice, int Qty, string? Note, AdjustmentType? Type = null)
{
    public static CostSnapshot Of(JobCostAdjustment a) => new(a.Description, a.UnitPrice, a.Qty, a.Note, a.AdjType);
}

/// One change. Item/ItemBefore are filled for a service row, Cost/CostBefore for an extra charge.
public record JobChangeDto(
    Guid Id, ChangeKind Kind,
    ItemSnapshot? Item, ItemSnapshot? ItemBefore,
    CostSnapshot? Cost, CostSnapshot? CostBefore);

internal static class LeadChanges
{
    private record Mark<T>(ChangeKind Kind, T? Before) where T : class;

    // Enums are stored as text, so reordering an enum later cannot change old records.
    private static readonly JsonSerializerOptions Json = new() { Converters = { new JsonStringEnumConverter() } };

    private static Mark<T>? Read<T>(string? json) where T : class =>
        json is null ? null : JsonSerializer.Deserialize<Mark<T>>(json, Json);

    private static string Write<T>(ChangeKind kind, T? before) where T : class =>
        JsonSerializer.Serialize(new Mark<T>(kind, before), Json);

    /// The new mark after a leader saved a row. before = the row just before this save, null for a new row.
    public static string? AfterSave<T>(string? mark, T? before, T now) where T : class
    {
        if (before is null) return Write<T>(ChangeKind.Added, null);

        var old = Read<T>(mark);
        if (old?.Kind == ChangeKind.Added) return mark;      // still a new row to the office

        var original = old?.Before ?? before;                // the first version, not the previous save
        return original.Equals(now) ? null : Write(ChangeKind.Changed, original);   // changed back = no mark
    }

    /// The mark for a row the leader removes. A row the leader added and removed again leaves no trace.
    public static string? AfterRemove<T>(string? mark, T current) where T : class
    {
        var old = Read<T>(mark);
        return old?.Kind == ChangeKind.Added ? null : Write(ChangeKind.Removed, old?.Before ?? current);
    }

    public static JobChangeDto ToDto(JobItem i)
    {
        var mark = Read<ItemSnapshot>(i.LeadChange)!;
        return new JobChangeDto(i.Id, mark.Kind, ItemSnapshot.Of(i), mark.Before, null, null);
    }

    public static JobChangeDto ToDto(JobCostAdjustment a)
    {
        var mark = Read<CostSnapshot>(a.LeadChange)!;
        return new JobChangeDto(a.Id, mark.Kind, null, null, CostSnapshot.Of(a), mark.Before);
    }
}