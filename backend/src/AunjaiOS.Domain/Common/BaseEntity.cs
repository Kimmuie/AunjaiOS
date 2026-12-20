namespace AunjaiOS.Domain.Common;

/// Every entity inherits this so common columns exist everywhere.
public abstract class BaseEntity
{
    // Guid v7 = random but time-ordered, which keeps database indexes fast.
    // (Plain Guid.NewGuid() is fully random and fragments indexes.)
    public Guid Id { get; set; } = Guid.CreateVersion7();

    public DateTime CreatedAt { get; set; }   // set automatically on insert
    public DateTime? UpdatedAt { get; set; }  // set automatically on update

    // Soft delete: rows are flagged instead of removed. For a business system
    // with money and history (jobs, payments), you rarely want real deletes.
    public bool IsDeleted { get; set; }
}