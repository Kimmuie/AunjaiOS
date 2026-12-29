"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { margin, modes, money, periodOf, totalsOf, type Mode, type Summary } from "@/components/dashboard/period";
import { SummaryChart } from "@/components/dashboard/SummaryChart";
import { TitledTable } from "@/components/dashboard/TitledTable";
import type { FinanceRow } from "@/components/finance/types";
import { itemTypes, today } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { authed } from "@/lib/session";
import { ChartColumnBig, CircleDollarSign } from "lucide-react";

type ServiceIncome = { name: string; count: number; amount: number };

const noSubscribe = () => () => {};
const lineNames: Record<string, string> = { ...itemTypes, Extra: "ค่าใช้จ่ายเพิ่มเติม", Discount: "ส่วนลด", Promotion: "โปรโมชั่น", Vat: "ภาษีมูลค่าเพิ่ม 7%" };
const titles: Record<Mode, { table: string; column: string; total: string }> = {
  day: { table: "รายวัน", column: "วันที่", total: "" },
  month: { table: "รายเดือน", column: "วันที่", total: "รวมทั้งเดือน" },
  quarter: { table: "รายไตรมาส", column: "เดือน", total: "รวมทั้งไตรมาส" },
  year: { table: "รายปี", column: "เดือน", total: "รวมทั้งปี" },
};

export default function DashboardPage() {
  // "Today" is only known in the browser, so the server renders an empty date.
  const now = useSyncExternalStore(noSubscribe, today, () => "");
  const [pickedDate, setDate] = useState("");
  const date = pickedDate || now;
  const [mode, setMode] = useState<Mode>("month");
  const [data, setData] = useState<{ key: string; rows: FinanceRow[]; services: ServiceIncome[] } | null>(null);
  const period = date ? periodOf(date, mode) : null;
  const range = period ? `from=${period.from}&to=${period.to}` : "";

  useEffect(() => {
    if (!range) return;
    let current = true; // ignore a slow answer for a period that is no longer chosen
    Promise.all([authed<FinanceRow[]>(`/finance?${range}`), authed<ServiceIncome[]>(`/finance/services?${range}`)]).then(
      ([rows, services]) => current && setData({ key: range, rows, services }),
      (e: Error) => current && toast(e.message));
    return () => { current = false; };
  }, [range]);

  const shown = period && data?.key === range ? data : null;
  const summary: Summary[] = shown ? period!.buckets.map((b) => ({
    ...b, ...totalsOf(shown.rows.filter((r) => r.date.startsWith(b.key)).map((r) => r.amount)),
  })) : [];
  const total = totalsOf(shown?.rows.map((r) => r.amount) ?? []);

  const expenses = new Map<string, number>();
  for (const r of shown?.rows ?? [])
    if (r.amount < 0) expenses.set(r.categoryName, (expenses.get(r.categoryName) ?? 0) + r.amount);

  const text = titles[mode];
  const green = (n: number) => <span className="font-bold text-green">{money(n)}</span>;
  const red = (n: number) => <span className="font-bold text-red">{money(n)}</span>;
  const profit = (n: number) => <span className={`font-bold ${n < 0 ? "text-red" : "text-yellow"}`}>{money(n)}</span>;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">ภาพรวมการดำเนินงาน</h1>
          <p className="text-sm text-muted">ศูนย์ควบคุมงานบริการ รายรับ และตรวจสอบผลงานทีมช่างแบบเรียลไทม์</p>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} onClick={(e) => e.currentTarget.showPicker()}
              className="cursor-pointer bg-transparent py-2 outline-none" />
          </label>
          <div className="flex rounded-lg border border-line bg-white p-1">
            {modes.map((m) => (
              <button key={m.value} type="button" onClick={() => setMode(m.value)} aria-pressed={mode === m.value}
                className={`cursor-pointer whitespace-nowrap rounded-md px-4 py-1.5 font-semibold ${mode === m.value ? "bg-navy text-white" : "hover:bg-soft"}`}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {!shown ? (
        <p className="flex min-h-[60dvh] items-center justify-center text-sm text-muted">กำลังโหลด…</p>
      ) : (
        <>
          <SummaryChart title={`กราฟเปรียบเทียบรายรับ-รายจ่าย และกำไรสุทธิ`} rows={summary} />

          <TitledTable title={`ตารางสรุปรายรับ-รายจ่าย`}
            headers={[text.column, "รายรับ", "รายจ่าย", "กำไรสุทธิ", "% กำไร"]}
            rows={summary.map((s) => ({ key: s.key, cells: [s.label, green(s.income), red(s.expense), profit(s.profit), margin(s)] }))}
            // One day is its own total.
            footer={mode === "day" ? undefined : [
              `${text.total}${mode === "year" ? ` (Total ${date.slice(0, 4)})` : ""}`,
              money(total.income), money(total.expense), money(total.profit), margin(total),
            ]} />

          <div className="grid items-start gap-4 xl:grid-cols-[3fr_2fr]">
            <TitledTable title="ข้อมูลรายรับแยกตามรายการบริการ" headers={["รายการบริการ", "จำนวนครั้ง", "ยอดรวม"]}
              rows={shown.services.map((s) => ({
                key: s.name,
                cells: [lineNames[s.name] ?? s.name, s.count || "-", s.amount < 0 ? red(s.amount) : green(s.amount)],
              }))} />
            <TitledTable title="ข้อมูลหมวดหมู่ค่าใช้จ่าย" headers={["หมวดหมู่", "ยอดรวม"]}
              rows={[...expenses].sort((a, b) => a[1] - b[1]).map(([name, amount]) => ({ key: name, cells: [name, red(amount)] }))} />
          </div>
        </>
      )}
    </div>
  );
}