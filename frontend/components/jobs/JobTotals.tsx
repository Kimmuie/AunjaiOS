import { Tag } from "lucide-react";
import { baht, costTitles, describe, type JobDetail } from "./types";

/** The price lines and total of one job. */
export function JobTotals({ job }: { job: JobDetail }) {
  // The server owns the total. Whatever it holds above the rows is the VAT.
  const lines = [
    ...job.items.map((i) => ({ key: i.id, label: describe(i), amount: (i.itemType === "BuyBack" ? -1 : 1) * i.lineTotal, unpriced: i.unitPrice === 0 })),
    ...job.adjustments.filter((a) => a.adjType !== "Deposit").map((a) => ({ key: a.id, label: `[${costTitles[a.adjType]}] ${a.description}`,
      amount: (a.adjType === "Discount" ? -1 : 1) * a.unitPrice * a.qty, unpriced: false })),
  ];
  const promoLines = (job.promotions ?? []).map((p, i) => ({ key: `promo${i}`, label: `ส่วนลดโปรโมชั่น (${p.name})`, amount: -p.amount, unpriced: false }));
  const vat = Math.round((job.totalAmount - [...lines, ...promoLines].reduce((sum, l) => sum + l.amount, 0)) * 100) / 100;
  if (vat > 0) lines.push({ key: "vat", label: "ภาษีมูลค่าเพิ่ม (VAT 7%)", amount: vat, unpriced: false });
  lines.push(...job.adjustments.filter((a) => a.adjType === "Deposit")
    .map((a) => ({ key: a.id, label: `[${costTitles.Deposit}]`, amount: -a.unitPrice * a.qty, unpriced: false })));
  lines.push(...promoLines);

  return (
    <div className="space-y-2 border-t border-line pt-3 text-sm">
      {lines.length === 0 && <p className="text-center text-muted">ไม่มีรายการ</p>}
      {lines.map((l) => (
        <p key={l.key} className={`flex justify-between gap-3 ${l.key.startsWith("promo") ? "font-bold text-green-text" : ""}`}>
          <span className="flex min-w-0 items-center gap-1.5">{l.key.startsWith("promo") && <Tag size={14} className="shrink-0" />}<span className="truncate">{l.label}</span></span>
          <span className="font-semibold">{l.unpriced ? "รอกำหนดราคา" : baht(l.amount)}</span>
        </p>
      ))}
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-lg font-bold">
        <p>ยอดรวมสุทธิโดยประมาณ<br />(Total Estimate)</p>
        <p className="text-2xl">{baht(job.balanceDue)}</p>
      </div>
    </div>
  );
}