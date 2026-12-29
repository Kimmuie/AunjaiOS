import { baht, thaiDate } from "@/components/jobs/types";

export type Mode = "day" | "month" | "quarter" | "year";
export const modes: { value: Mode; label: string }[] = [
  { value: "day", label: "รายวัน" },
  { value: "month", label: "รายเดือน" },
  { value: "quarter", label: "ไตรมาส" },
  { value: "year", label: "รายปี" },
];

export type Bucket = { key: string; label: string; short: string }; // key = start of the date, "2026-12-22" or "2026-12"
export type Summary = Bucket & { income: number; expense: number; profit: number }; // expense is 0 or below

const iso = (y: number, m: number, d = 1) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const lastDay = (y: number, m: number) => new Date(y, m, 0).getDate(); // m is 1-12
const monthName = (y: number, m: number, style: "long" | "short") =>
  new Date(y, m - 1).toLocaleDateString("th-TH", { month: style });

/** The dates a choice covers, and one bucket per table row (and per group of bars). */
export function periodOf(date: string, mode: Mode) {
  const [y, m] = date.split("-").map(Number);
  if (mode === "day")
    return { from: date, to: date, buckets: [{ key: date, label: thaiDate(date), short: thaiDate(date) }] };

  if (mode === "month") {
    const days = Array.from({ length: lastDay(y, m) }, (_, i) => iso(y, m, i + 1));
    return {
      from: days[0], to: days[days.length - 1],
      buckets: days.map((d, i) => ({ key: d, label: thaiDate(d), short: String(i + 1) })),
    };
  }

  const first = mode === "quarter" ? m - ((m - 1) % 3) : 1;
  const count = mode === "quarter" ? 3 : 12;
  const months = Array.from({ length: count }, (_, i) => first + i);
  return {
    from: iso(y, first), to: iso(y, first + count - 1, lastDay(y, first + count - 1)),
    buckets: months.map((month) => ({ key: iso(y, month).slice(0, 7), label: monthName(y, month, "long"), short: monthName(y, month, "short") })),
  };
}

export const totalsOf = (amounts: number[]) => {
  const income = amounts.reduce((sum, a) => sum + Math.max(a, 0), 0);
  const expense = amounts.reduce((sum, a) => sum + Math.min(a, 0), 0);
  return { income, expense, profit: income + expense };
};

export const money = baht;
export const margin = (s: { income: number; profit: number }) => (s.income > 0 ? `${((s.profit / s.income) * 100).toFixed(2)}%` : "-");
