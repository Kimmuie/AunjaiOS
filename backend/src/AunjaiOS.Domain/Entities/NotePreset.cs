namespace AunjaiOS.Domain.Entities;

/// A ready-made หมายเหตุ, managed in the settings page.
public class NotePreset : BaseEntity
{
    public string Text { get; set; } = string.Empty;
    public NoteColor Color { get; set; }
}
