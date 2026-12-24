// Same names as the backend JobStatus enum. One place for Thai labels and colours.
export type JobStatus = "Pending" | "InProgress" | "Completed" | "Problem";

export const jobStatus: Record<JobStatus, { label: string; badge: string; stripe: string }> = {
  Pending: { label: "รอเริ่มงาน", badge: "bg-soft text-muted", stripe: "border-l-line" },
  InProgress: { label: "กำลังดำเนินการ", badge: "bg-yellow-soft text-yellow-text", stripe: "border-l-yellow" },
  Completed: { label: "เสร็จสิ้น", badge: "bg-green-soft text-green-text", stripe: "border-l-green" },
  Problem: { label: "มีปัญหา", badge: "bg-red-soft text-red-text", stripe: "border-l-red" },
};
