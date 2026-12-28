namespace AunjaiOS.Domain.Entities;

/// One หมายเหตุ line on one job's quotation or receipt.
/// The text is copied, so editing a preset later does not change old documents.
public class JobNote : BaseEntity
{
    public Guid JobId { get; set; }
    public Job Job { get; set; } = null!;

    public DocumentKind Kind { get; set; }
    public string Text { get; set; } = string.Empty;
    public NoteColor Color { get; set; }
    public int SortOrder { get; set; }
}
