"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { stateOf, states, today, type Job } from "./types";

const key = (d: Date) => d.toLocaleDateString("sv-SE"); // yyyy-mm-dd in local time
const monthOf = (day: string) => new Date(`${day.slice(0, 7)}-01T00:00`);
const weekDays = [
  ["Mon", "จันทร์"], ["Tue", "อังคาร"], ["Wed", "พุธ"], ["Thu", "พฤหัสบดี"], ["Fri", "ศุกร์"], ["Sat", "เสาร์"], ["Sun", "อาทิตย์"],
];

// Short words, so they fit a day box on a phone.
const shortLabels: Record<keyof typeof states, string> = { Pending: "รอเริ่ม", InProgress: "ดำเนิน", Completed: "เสร็จสิ้น", Problem: "ปัญหา", Draft: "ร่าง" };

type Props = {
  jobs: Job[];
  day: string; // the selected date
  onSelect: (day: string) => void;
};

/** One month of jobs, used by the office and the technician pages. Phones (below md) get a compact layout. */
export function MonthCalendar({ jobs, day, onSelect }: Props) {
  // The month on screen. When the selected date changes (a new day began, say), it goes to that date's month.
  const [view, setView] = useState(() => ({ day, month: monthOf(day) }));
  const month = view.day === day ? view.month : monthOf(day);
  const setMonth = (next: Date) => setView({ day, month: next });
  const offset = (month.getDay() + 6) % 7; // weeks start on Monday
  const weeks = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  const dates = Array.from({ length: weeks * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - offset + 1));
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));

  return (
    <div className="overflow-x-auto">
      <div className="flex items-center justify-center gap-4 py-5 md:py-3">
        <Button variant="secondary" className="p-2!" aria-label="เดือนก่อน" onClick={() => move(-1)}><ChevronLeft size={16} /></Button>
        <h2 className="min-w-48 text-center text-2xl font-bold md:text-xl">{month.toLocaleDateString("th-TH", { month: "long", year: "numeric" })}</h2>
        <Button variant="secondary" className="p-2!" aria-label="เดือนถัดไป" onClick={() => move(1)}><ChevronRight size={16} /></Button>
      </div>
      {/* Phone: gap-px over a grey background draws the lines. Desktop: each day has its own border. */}
      <div className="grid grid-cols-7 gap-px border-b border-line bg-line text-xs md:min-w-160 md:gap-0 md:border-b-0 md:bg-transparent">
        {weekDays.map(([en, th]) => (
          <b key={en} className="bg-navy py-3 text-center text-sm text-white md:py-2 md:text-xs">
            <span className="md:hidden">{en}</span><span className="hidden md:inline">{th}</span>
          </b>
        ))}
        {dates.map((d) => {
          const date = key(d);
          const inMonth = d.getMonth() === month.getMonth();
          const list = jobs.filter((j) => j.scheduledDate === date);
          const selected = date === day;
          return (
            <button key={date} type="button" onClick={() => onSelect(date)} aria-pressed={selected}
              aria-label={`${d.getDate()} มี ${list.length} งาน`}
              className={cn("flex min-h-30 min-w-0 cursor-pointer flex-col items-center gap-2 px-0.5 py-2 md:items-stretch md:justify-between md:gap-1 md:border md:border-line md:p-2",
                selected ? "bg-yellow-soft md:border-yellow" : inMonth ? "bg-white" : "md:bg-soft md:text-muted",
                !inMonth && "max-md:invisible")}> {/* on phones other months are plain grey */}
              <span className="flex flex-col items-center gap-2 md:w-full md:flex-row md:justify-between">
                {inMonth
                  ? <b className={`whitespace-nowrap rounded-md px-1.5 py-0.5 sm:px-2 ${list.length ? "bg-soft" : "bg-red-soft text-red-text"} ${selected ? "md:bg-yellow md:text-navy" : ""}`}>{list.length} งาน</b>
                  : <span />}
                {/* selected = yellow circle, today = navy circle */}
                <span className={`flex size-7 items-center justify-center rounded-full text-sm font-semibold md:size-6 md:text-xs md:font-normal ${selected ? "bg-yellow text-navy md:font-bold" : date === today() ? "bg-navy text-white" : ""}`}>{d.getDate()}</span>
              </span>
              <span className="w-full text-left text-[11px] md:text-xs">
                {inMonth && list.length === 0 && <span className="block text-muted md:hidden">-</span>}
                {(Object.keys(states) as (keyof typeof states)[]).map((state) => {
                  const count = list.filter((j) => stateOf(j) === state).length;
                  // The full word for "in progress" does not fit in a day box.
                  const full = state === "InProgress" ? "ดำเนินการ" : states[state].label;
                  return count > 0 && (
                    <span key={state} className={`block whitespace-nowrap ${states[state].text}`}>
                      <span className="md:hidden">{shortLabels[state]}</span><span className="hidden md:inline">{full}</span> {count}
                    </span>
                  );
                })}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}