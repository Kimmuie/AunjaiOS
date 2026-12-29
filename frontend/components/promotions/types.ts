import { today } from "@/components/jobs/types";

export type PromoType = "StampCard" | "DiscountAmount";
export type Promotion = {
  id: string; name: string; promoType: PromoType; stampGoal: number; discountValue: number;
  conditionTypes: string[]; discountTypes: string[]; note: string; startDate: string; endDate: string; isActive: boolean;
};

export const promoTypes: Record<PromoType, string> = { StampCard: "บัตรสะสม", DiscountAmount: "สิทธิพิเศษ" };
export const cleaningTypes = ["Normal", "Special", "CoilHang", "MajorWash"];
export const stampOptions = Array.from({ length: 29 }, (_, i) => ({ value: String(i + 2), label: String(i + 2) }));

export const promoStatuses = {
  Open: { label: "เปิดใช้งาน", color: "bg-green-soft text-green-text border-green" },
  Waiting: { label: "รอเริ่ม", color: "bg-yellow-soft text-yellow-text border-yellow" },
  Closed: { label: "ปิดใช้งาน", color: "bg-red-soft text-red-text border-red" },
  Expired: { label: "หมดอายุ", color: "bg-soft text-muted border-line" },
};

/** Worked out from the dates, so nothing has to run at midnight. */
export const statusOf = (p: Promotion): keyof typeof promoStatuses =>
  !p.isActive ? "Closed" : today() < p.startDate ? "Waiting" : today() > p.endDate ? "Expired" : "Open";

export type PromotionCustomer = {
  code: string; name: string; phone: string; address: string; stamps: number; times: number;
  type: "Individual" | "Company"; taxId: string | null; companyAddress: string | null;
  lineId: string | null; facebook: string | null; places: string[];
};
export type PromotionUsage = { units: number; amount: number; customers: PromotionCustomer[] };