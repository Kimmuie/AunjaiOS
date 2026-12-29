"use client";

import { useState } from "react";
import { money, type Summary } from "@/components/dashboard/period";
import { Card } from "@/components/ui/Card";

const series = [
  { label: "รายรับ", color: "bg-green", value: (s: Summary) => s.income },
  { label: "รายจ่าย", color: "bg-red", value: (s: Summary) => -s.expense }, // drawn upward, next to income
  { label: "กำไรสุทธิ", color: "bg-yellow", value: (s: Summary) => s.profit },
];

/** Grouped bars of the same numbers as the summary table. A loss hangs below the zero line. */
export function SummaryChart({ title, rows }: { title: string; rows: Summary[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const values = rows.flatMap((r) => series.map((s) => s.value(r)));
  const top = Math.max(0, ...values);
  const bottom = Math.min(0, ...values);
  const range = top - bottom || 1;
  const zero = (top / range) * 100; // distance of the zero line from the top, in %
  const shown = hover === null ? null : rows[hover];
    // The tooltip opens beside the hovered group, toward the side with more room, so it stays on screen.
  const middle = (((hover ?? 0) + 0.5) / rows.length) * 100;
  const beside = middle <= 50 ? { left: `calc(${middle}% + 1.5rem)` } : { right: `calc(${100 - middle}% + 1.5rem)` };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold">{title}</h2>
        <ul className="flex gap-4 text-xs font-semibold text-muted">
          {series.map((s) => (
            <li key={s.label} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${s.color}`} />{s.label}</li>
          ))}
        </ul>
      </div>

      <div className="relative mt-4" onMouseLeave={() => setHover(null)}>
        <div className="relative h-52">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="absolute inset-x-0 border-t border-dashed border-line" style={{ top: `${i * 25}%` }} />
          ))}
          <div className="absolute inset-x-0 border-t border-line" style={{ top: `${zero}%` }} />
          <div className="absolute inset-0 flex">
            {rows.map((row, i) => (
              <div key={row.key} onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}
                className={`flex min-w-0 flex-1 justify-center gap-0.5 px-px ${hover === i ? "bg-navy/5" : ""}`}>
                {series.map((s) => {
                  const value = s.value(row);
                  const height = (Math.abs(value) / range) * 100;
                  return (
                    <div key={s.label} className="relative max-w-2.5 flex-1">
                      <div className={`absolute inset-x-0 ${s.color} ${value < 0 ? "rounded-b-sm" : "rounded-t-sm"}`}
                        style={{ top: `${value < 0 ? zero : zero - height}%`, height: `${height}%` }} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1 flex text-center text-xs text-muted">
          {rows.map((row) => <span key={row.key} className="min-w-0 flex-1 whitespace-nowrap">{row.short}</span>)}
        </div>
        {shown && (
          <div className="pointer-events-none absolute top-0 z-10 rounded-lg border border-line bg-white p-3 text-xs shadow-lg" style={beside}>
            <p className="mb-1 font-bold">{shown.label}</p>
            {series.map((s) => (
              <p key={s.label} className="flex items-center gap-1.5 whitespace-nowrap">
                <span className={`size-2 rounded-sm ${s.color}`} />{s.label}
                <span className="ml-auto pl-4 font-semibold">{money(s.label === "รายจ่าย" ? shown.expense : s.value(shown))}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
