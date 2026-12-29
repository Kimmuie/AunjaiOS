import { Award, Check, CreditCard } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";

type Props = {
  name: string; goal: number; discount: number; note: string; endDate: string;
  customer?: { code: string; name: string; address: string; phone: string; stamps: number }; // none = the form's sample
  action?: React.ReactNode; // shown beside the heading
  ref?: React.Ref<HTMLDivElement>; // the navy card, for copying it as a picture
};

/** What the customer's stamp card looks like, filled in as the form is typed. */
export function StampCardPreview({ name, goal, discount, note, endDate, customer, action, ref }: Props) {
  const expires = endDate ? new Date(`${endDate}T00:00`).toLocaleDateString("th-TH-u-ca-gregory", { dateStyle: "long" }).replace("ค.ศ. ", "") : "-";

  return (
    <div className="space-y-4 rounded-xl border border-line p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle icon={CreditCard}>{customer ? "บัตรสะสม" : "ตัวอย่างบัตรสะสม"}</SectionTitle>
        {action}
      </div>
      <div ref={ref} className="space-y-5 rounded-xl bg-navy p-4 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white pb-5">
          <div>
            <p className="text-xl font-bold">บัตรสะสมแต้มร้านอุ่นใจแคร์</p>
            <p className="text-sm">{name || "ชื่อโปรโมชั่น"}</p>
          </div>
          <div className="text-right text-yellow">
            <p className="text-sm">รหัสสมาชิก:</p>
            <p className="text-lg">#{customer?.code ?? "CUS-00000"}</p>
          </div>
        </div>

        <div className="rounded-lg bg-navy-light p-4 text-sm text-yellow">
          <p className="text-base font-bold text-white">{customer?.name ?? "ชื่อ"}</p>
          <p>{customer ? customer.address || "-" : "ที่อยู่"}</p>
          <p>{customer ? `เบอร์โทร: ${customer.phone}` : "เบอร์โทร"}</p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {Array.from({ length: goal }, (_, i) => (
            <span key={i} className={`flex size-12 items-center justify-center rounded-lg font-bold ${
              !customer || i < customer.stamps ? "bg-yellow text-navy" : "bg-navy-light text-white"}`}>
              {i < (customer ? customer.stamps : goal - 1) ? <Check size={22} strokeWidth={3} /> : i + 1}
            </span>
          ))}
          <span className="flex min-w-28 flex-col items-center gap-2 rounded-lg bg-yellow px-4 py-4 text-sm font-bold text-navy">
            <Award size={24} />ลดสูงสุด {discount.toLocaleString("en-US")}.-
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-navy-light p-4 text-sm">
          <p className="min-w-0 break-words">หมายเหตุ: {note || "-"}</p>
          <div className="text-right">
            <p className="text-yellow">วันหมดอายุสิทธิ์:</p>
            <p>{expires}</p>
          </div>
        </div>
      </div>
    </div>
  );
}