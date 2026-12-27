"use client";

import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { JobActions } from "./JobActions";
import { baht, byAppointment, states, stateOf, summary, thaiDate, today, type Job } from "./types";

const key = (d: Date) => d.toLocaleDateString("sv-SE"); // yyyy-mm-dd in local time
const weekDays = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"];
const shown = 4; // cards in the side panel

type Props = {
  jobs: Job[];
  day: string; // the selected date, shared with the list view
  onDayChange: (day: string) => void;
  onShowList: () => void;
};

export function JobCalendar({ jobs, day, onDayChange, onShowList }: Props) {
  const [month, setMonth] = useState(() => new Date(`${day.slice(0, 7)}-01T00:00`)); // opens on the selected month
  const offset = (month.getDay() + 6) % 7; // weeks start on Monday
  const weeks = Math.ceil((offset + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  const dates = Array.from({ length: weeks * 7 }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i - offset + 1));
  const move = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const chosen = jobs.filter((j) => j.scheduledDate === day).sort(byAppointment(1));

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[1fr_22rem]">
      <Card className="overflow-x-auto p-0!">
        <div className="flex items-center justify-center gap-4 py-3">
          <Button variant="secondary" className="p-2!" aria-label="เดือนก่อน" onClick={() => move(-1)}><ChevronLeft size={16} /></Button>
          <h2 className="min-w-48 text-center text-xl font-bold">{month.toLocaleDateString("th-TH", { month: "long", year: "numeric" })}</h2>
          <Button variant="secondary" className="p-2!" aria-label="เดือนถัดไป" onClick={() => move(1)}><ChevronRight size={16} /></Button>
        </div>
        <div className="grid min-w-160 grid-cols-7 text-xs">
          {weekDays.map((d) => <b key={d} className="bg-navy py-2 text-center text-white">{d}</b>)}
          {dates.map((d) => {
            const list = jobs.filter((j) => j.scheduledDate === key(d));
            const inMonth = d.getMonth() === month.getMonth();
            return (
              <button key={key(d)} type="button" onClick={() => onDayChange(key(d))} aria-pressed={key(d) === day}
                className={`flex min-h-24 cursor-pointer flex-col justify-between gap-1 border p-2 text-left ${key(d) === day ? "border-yellow bg-yellow-soft" : inMonth ? "border-line" : "border-line bg-soft text-muted"}`}>
                <span className="flex w-full items-center justify-between">
                  {inMonth ? <b className={`rounded px-2 py-0.5 ${list.length ? "bg-soft" : "bg-red-soft text-red-text"}`}>{list.length} งาน</b> : <span />}
                  <span className={key(d) === today() ? "flex size-6 items-center justify-center rounded-full bg-navy text-white" : ""}>{d.getDate()}</span>
                </span>
                <span>
                  {Object.entries(states).map(([state, s]) => {
                    const count = list.filter((j) => stateOf(j) === state).length;
                    return count > 0 && <span key={state} className={`block ${s.text}`}>{s.label} {count}</span>;
                  })}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="space-y-3">
        <h3 className="flex justify-between gap-2 font-bold"><span>ตารางงานวันที่เลือก: {thaiDate(day)}</span><span className="text-sm">{chosen.length} งาน</span></h3>
        {chosen.length === 0 && <p className="py-6 text-center text-sm text-muted">ไม่มีงานในวันนี้</p>}
        {chosen.slice(0, shown).map((j) => (
          <div key={j.id} className={`space-y-1 rounded-xl border border-l-4 border-line p-3 text-sm ${states[stateOf(j)].edge}`}>
            <p className="flex items-center justify-between gap-2">
              <span><span className="mr-2 rounded bg-soft px-2 py-1 text-xs font-bold">{j.teamName ?? "-"}</span>{j.timeSlot ?? "-"}</span>
              <b>{baht(j.totalAmount)}</b>
            </p>
            <p className="font-bold">{j.customerName}</p>
            <p className="flex items-center gap-2"><Phone size={14} />{j.customerPhone}</p>
            <p className="flex items-center gap-2"><MapPin size={14} className="shrink-0" />{j.placeName}</p>
            <ul className="border-t border-line pt-1">{summary(j).map((line, i) => <li key={i}>{line}</li>)}</ul>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="flex items-center gap-2">#{j.jobNumber ?? "Draft"}<Pill {...states[stateOf(j)]} /></span>
              <JobActions />
            </div>
          </div>
        ))}
        {chosen.length > shown && (
          <Button variant="secondary" className="flex w-full items-center justify-center gap-2" onClick={onShowList}>
            ดูรายการทั้งหมด {chosen.length} งานของวันนี้<ArrowRight size={16} />
          </Button>
        )}
      </Card>
    </div>
  );
}
