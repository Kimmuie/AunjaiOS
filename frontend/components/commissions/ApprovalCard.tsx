"use client";

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { baht } from "@/components/jobs/types";
import { cn } from "@/lib/cn";

export type Chip = { key: string; name: string; pct: number; amount: number };

type Props = {
  title: string;
  count: number;
  chips: Chip[];
  totalLabel: string;
  total: number;
  approved: boolean;
  onApprove: () => Promise<void>;
  children: React.ReactNode; // shown when the card is open
};

/** A navy card that opens and closes: one payment waiting for approval, or already paid. */
export function ApprovalCard({ title, count, chips, totalLabel, total, approved, onApprove, children }: Props) {
  const [open, setOpen] = useState(!approved);
  const [busy, setBusy] = useState(false);

  async function approve() {
    setBusy(true); // stops a double click from sending twice
    await onApprove();
    setBusy(false);
  }

  const toggle = () => setOpen(!open);

  return (
    <section className="overflow-hidden rounded-xl border border-line bg-white">
      {/* A click anywhere on the navy area opens or closes the card. The chevron does it for the keyboard. */}
      <header onClick={toggle} className="cursor-pointer space-y-3 bg-navy p-4 text-white">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="min-w-32 flex-1">
            <p className="font-bold">{title}</p>
            <p className="text-xs">{count} รายการ</p>
          </div>
          <div className="text-right">
            <p className="text-xs">{totalLabel}</p>
            <p className="text-2xl font-bold text-yellow">{baht(total)}</p>
          </div>
          {approved ? (
            <span className="rounded-lg border border-green bg-green-soft px-4 py-2 text-sm font-semibold text-green-text">จ่ายแล้ว</span>
          ) : (
            <Button onClick={(e) => { e.stopPropagation(); approve(); }} disabled={busy} className="flex items-center gap-2"><Check size={16} />อนุมัติ</Button>
          )}
          {/* no onClick: the click reaches the header */}
          <button type="button" aria-expanded={open} aria-label={open ? "ย่อ" : "ขยาย"} className="cursor-pointer p-1">
            <ChevronDown size={20} className={cn("transition-transform duration-200", open && "rotate-180")} />
          </button>
        </div>

        <ul className="flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <li key={c.key} className="rounded-md bg-navy-light px-3 py-1.5 text-xs">
              <span className={c.pct === 0 ? "line-through" : ""}>{c.name}</span>{" "}
              <span className={cn("ml-1 font-bold", c.pct === 0 ? "text-red" : "text-yellow")}>
                {Math.round(c.pct)}% ({baht(c.amount)})
              </span>
            </li>
          ))}
        </ul>
      </header>
      {open && children}
    </section>
  );
}