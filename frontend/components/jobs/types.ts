import { Eye, FileText, Pencil, Receipt } from "lucide-react";
import type { RowAction } from "@/components/ui/RowActions";

export type JobStatus = "Pending" | "InProgress" | "Completed" | "Problem";
export type Job = {
  id: string; jobNumber: string | null; customerName: string; customerPhone: string; lineId: string | null; facebook: string | null; placeName: string | null; customerCode: string;
  googleMapsUrl: string | null;
  scheduledDate: string; timeSlot: string | null; status: JobStatus; draftStatus: "Draft" | "Finalized";
  totalAmount: number; teamName: string | null;
  items: { itemType: string; acType: string | null; btu: number | null; qty: number }[];
  adjustments: { adjType: "ExtraCharge" | "Discount" | "Deposit"; description: string; qty: number; amount: number }[];
  changes: JobChange[];
  warranties: { itemType: string; months: number; until: string | null }[]; // until = null while not completed
  nextServiceDate: string | null;
};

/** What a team leader changed on one row. "before" is what the office had. */
export type ItemSnapshot = { itemType: string; acType: string | null; btu: number | null; qty: number; brand: string | null; model: string | null; note: string | null; unitPrice?: number | null };
export type CostSnapshot = { description: string; unitPrice: number; qty: number; note: string | null; type?: Job["adjustments"][number]["adjType"] | null };
export type JobChange = {
  id: string; kind: "Changed" | "Added" | "Removed";
  item: ItemSnapshot | null; itemBefore: ItemSnapshot | null;
  cost: CostSnapshot | null; costBefore: CostSnapshot | null;
};

export const itemTypes: Record<string, string> = {
  Normal: "ล้างแอร์ทั่วไป", Special: "ล้างแอร์พิเศษ", CoilHang: "แขวนคอยล์", MajorWash: "ตัดล้างใหญ่", Repair: "ซ่อมอาการเสีย",
  Install: "ติดตั้งแอร์", BuyInstall: "ซื้อแอร์พร้อมติดตั้ง", Uninstall: "ย้ายตำแหน่ง", BuyBack: "รับซื้อแอร์", Inspect: "ตรวจเช็คระบบ",
};
export const costTitles = { Deposit: "เก็บค่ามัดจำ", Discount: "ส่วนลด", ExtraCharge: "ค่าใช้จ่ายเพิ่มเติม" };
export const acTypes: Record<string, string> = { Wall: "แอร์ติดผนัง", Ceiling: "แอร์แขวน", Concealed: "แอร์เปลือยฝังฝ้า", FourWay: "แอร์ 4 ทิศทาง" };
export const statuses: Record<JobStatus, { label: string; color: string; text: string; edge: string }> = {
  Pending: { label: "รอเริ่มงาน", color: "bg-soft text-muted border-line", text: "text-muted", edge: "border-l-line" },
  InProgress: { label: "กำลังดำเนินการ", color: "bg-yellow-soft text-yellow-text border-yellow", text: "text-yellow", edge: "border-l-yellow" },
  Completed: { label: "เสร็จสิ้น", color: "bg-green-soft text-green-text border-green", text: "text-green", edge: "border-l-green" },
  Problem: { label: "มีปัญหา", color: "bg-red-soft text-red-text border-red", text: "text-red", edge: "border-l-red" },
};
const draft = { label: "บันทึกร่าง", color: "bg-soft text-muted border-line", text: "text-muted", edge: "border-l-line" };

// A draft is shown as a draft, whatever its status column says.
export const stateOf = (j: Job) => (j.draftStatus === "Draft" ? "Draft" : j.status);
export const states = { ...statuses, Draft: draft };

export const toOptions = (map: Record<string, string>) => Object.entries(map).map(([value, label]) => ({ value, label }));
export const describe = (i: Job["items"][number]) =>
  `${itemTypes[i.itemType]}${i.acType ? ` (${acTypes[i.acType]}${i.btu ? ` ${i.btu.toLocaleString()} BTU` : ""})` : ""} x ${i.qty} เครื่อง`;
export const summary = (j: Job) => [
  ...j.items.map(describe),
  ...j.adjustments.map((a) =>
    a.adjType === "Deposit" ? `[เก็บค่ามัดจำ] ${a.amount.toLocaleString()} บาท`
      : a.adjType === "Discount" ? `[ส่วนลด] ${a.description} ${a.amount.toLocaleString()} บาท`
        : `[ค่าใช้จ่ายเพิ่มเติม] ${a.description} x ${a.qty}`),
];
export const deposit = (j: Job) => j.adjustments.filter((a) => a.adjType === "Deposit").reduce((sum, a) => sum + a.amount, 0);
export const today = () => new Date().toLocaleDateString("sv-SE"); // yyyy-mm-dd in local time
export const thaiDate = (date: string) => new Date(`${date}T00:00`).toLocaleDateString("th-TH-u-ca-gregory", { dateStyle: "medium" });
// Satang are shown only when there are some: ฿1,200 but ฿7,837.50
export const baht = (n: number) => {
  const value = Math.round(n * 100) / 100;
  return `${value < 0 ? "-" : ""}฿${Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2 })}`;
};

/** Start of a typed time slot in minutes, from the first "10:00" or "10.00" in it. null = no time found. */
export const startMinutes = (slot: string | null) => {
  const m = slot?.match(/(\d{1,2})[:.](\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** Orders jobs by date, then start time. A job with no readable time stays last in both directions. */
export const byAppointment = (direction: 1 | -1) => (a: Job, b: Job) => {
  const [x, y] = [startMinutes(a.timeSlot), startMinutes(b.timeSlot)];
  return direction * a.scheduledDate.localeCompare(b.scheduledDate)
    || (x === null || y === null ? Number(x === null) - Number(y === null) : direction * (x - y));
};

/** Whole days from today to a date. Negative = the date has passed. */
export const daysUntil = (date: string) => Math.round((Date.parse(date) - Date.parse(today())) / 86_400_000);
export const countdown = (date: string) => {
  const days = daysUntil(date);
  return days > 0 ? `อีก ${days} วัน` : days === 0 ? "ครบกำหนดวันนี้" : `เลยกำหนด ${-days} วัน`;
};

/** Orders by an optional date. Jobs without one stay last in both directions. */
export const byDate = (pick: (j: Job) => string | null | undefined, direction: 1 | -1) => (a: Job, b: Job) => {
  const [x, y] = [pick(a), pick(b)];
  return x && y ? direction * x.localeCompare(y) : Number(!x) - Number(!y);
};
/** The warranty that ends first. */
export const warrantyEnd = (j: Job) => j.warranties?.map((w) => w.until).filter(Boolean).sort()[0];

/** One job with everything the view and edit popups need (GET /jobs/{id}). */
export type JobDetail = {
  id: string; jobNumber: string | null; customerId: string; customerName: string; customerPhone: string;
  placeId: string | null; placeName: string | null; googleMapsUrl: string | null; lat: number | null; lng: number | null;
  teamId: string | null; teamName: string | null; scheduledDate: string; timeSlot: string | null;
  status: JobStatus; draftStatus: Job["draftStatus"]; totalAmount: number; balanceDue: number;
  canChangeStatus: boolean; canEditWork: boolean; // false for a technician who does not lead the team
  items: { id: string; itemType: string; acType: string | null; btu: number | null; qty: number; brand: string | null; model: string | null; note: string | null; unitPrice: number; lineTotal: number }[];
  adjustments: { id: string; adjType: Job["adjustments"][number]["adjType"]; description: string; unitPrice: number; qty: number; note: string | null }[];
  changes: JobChange[];
  promotions?: { name: string; amount: number }[]; // automatic discounts
};

export const jobActions = (onView: () => void, onEdit: () => void, onDocument: (kind: "quotation" | "receipt") => void): RowAction[] => [
  { label: "ดูรายละเอียด", icon: Eye, onClick: onView },
  { label: "แก้ไข", icon: Pencil, onClick: onEdit },
  { label: "ใบเสนอราคา", icon: FileText, onClick: () => onDocument("quotation") },
  { label: "ใบเสร็จ", icon: Receipt, onClick: () => onDocument("receipt") },
];