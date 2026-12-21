namespace AunjaiOS.Domain.Enums;

public enum JobStatus { Pending, InProgress, Completed, Problem }   // รอเริ่มงาน / กำลังดำเนินการ / เสร็จสิ้น / มีปัญหา
public enum DraftStatus { Draft, Finalized }
public enum AdjustmentType { Deposit, Discount, ExtraCharge }
public enum CommissionRunStatus { PendingApprove, Approved }