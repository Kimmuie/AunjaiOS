export type FinanceRow = {
  key: string;
  id: string | null; // only hand-typed records have one
  date: string;
  source: "Manual" | "Job" | "Commission" | "Monthly";
  title: string;
  note: string | null;
  categoryName: string;
  categoryId: string | null;
  itemId: string | null;
  amount: number; // above 0 = รายรับ, below 0 = รายจ่าย
};
export type Category = { id: string; name: string; color: string };
export type Item = { id: string; name: string; categoryId: string };

// Recorded by the commission page, so they cannot be chosen here.
export const autoItems = ["ค่าคอมมิชชั่นช่าง", "ค่าใช้จ่ายรายเดือน"];

// The colors a หมวดหมู่ can have, chosen in the บัญชี settings.
export const categoryColors: Record<string, { label: string; pill: string }> = {
  Gray: { label: "เทา", pill: "border-line bg-soft text-muted" },
  Red: { label: "แดง", pill: "border-red bg-red-soft text-red-text" },
  Yellow: { label: "เหลือง", pill: "border-yellow bg-yellow-soft text-yellow-text" },
  Green: { label: "เขียว", pill: "border-green bg-green-soft text-green-text" },
};
export const pillOf = (color?: string) => (categoryColors[color ?? ""] ?? categoryColors.Gray).pill;