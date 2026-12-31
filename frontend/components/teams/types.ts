export type Member = { id: string; userId: string; fullName: string; phone: string; memberRole: "Lead" | "Tech"; status: "Available" | "Absent" };
export type Gear = { equipmentItemId: string; name: string; status: "Ready" | "Low" | "Out" | "None" };
export type Team = { id: string; teamName: string; vehicleUsed: string | null; members: Member[]; equipment: Gear[] };
export type Staff = { id: string; fullName: string; nickname: string | null; email: string; phone: string; avatarUrl: string | null; role: string };

export const memberStatus = {
  Available: { label: "มาทำงาน", color: "bg-green-soft text-green-text border-green" },
  Absent: { label: "ลางาน", color: "bg-red-soft text-red-text border-red" },
};
export const gearStatus = {
  Ready: { label: "พร้อม", color: "bg-green-soft text-green-text border-green" },
  Low: { label: "น้อย", color: "bg-yellow-soft text-yellow-text border-yellow" },
  Out: { label: "หมด", color: "bg-red-soft text-red-text border-red" },
  None: { label: "ไม่มี", color: "bg-white text-muted border-white" },
};
export const roles: Record<string, { label: string; color: string }> = {
  Cancelled: { label: "ยกเลิก", color: gearStatus.Out.color },
  Awaiting: { label: "รอตรวจสอบ", color: gearStatus.Low.color },
  Technician: { label: "ช่าง", color: gearStatus.Ready.color },
  Admin: { label: "แอดมิน", color: gearStatus.Ready.color },
  Owner: { label: "เจ้าของ", color: gearStatus.None.color },
};
export const toOptions = (map: Record<string, { label: string }>) =>
  Object.entries(map).map(([value, { label }]) => ({ value, label }));
export type Expense = { userId: string; name: string; payDay: number; amount: number };