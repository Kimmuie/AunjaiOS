namespace AunjaiOS.Domain.Enums;

public enum UserRole { Cancelled, Awaiting, Technician, Admin, Owner }
public enum ApprovalStatus { Pending, Approved, Rejected }
public enum MemberRole { Lead, Tech }
public enum MemberStatus { Available, Absent }            // มาทำงาน / ลางาน
public enum EquipmentStatus { Ready, Low, Out, None }     // พร้อม / น้อย / หมด / ไม่มี
public enum CustomerType { Individual, Company }