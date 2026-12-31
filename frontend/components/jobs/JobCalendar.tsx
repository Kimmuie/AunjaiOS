"use client";

import { MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RowActions, type RowAction } from "@/components/ui/RowActions";
import { baht, states, stateOf, summary, thaiDate, type Job } from "./types";
import { MonthCalendar } from "./MonthCalendar";
import { EditedBadge } from "./EditedBadge";

const step = 5; // cards shown at first, and added by each "show more"

type Props = {
  jobs: Job[];
  day: string; // the selected date, shared with the list view
  onDayChange: (day: string) => void;
  compare: (a: Job, b: Job) => number; // order of the day schedule
  actions: (id: string) => RowAction[];
};

export function JobCalendar({ jobs, day, onDayChange, compare, actions }: Props) {
  const [more, setMore] = useState({ day, count: step });
  const shown = more.day === day ? more.count : step; // another date starts from the top again
  const chosen = jobs.filter((j) => j.scheduledDate === day).sort(compare);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_24rem]">
      <Card className="self-start overflow-hidden p-0!">
        <MonthCalendar jobs={jobs} day={day} onSelect={onDayChange} />
      </Card>

      {/* On wide screens the panel is taken out of the flow, so the calendar alone sets the row height. */}
      <div className="relative">
        <Card className="px-0 flex max-h-[40rem] flex-col gap-3 xl:absolute xl:inset-0 xl:max-h-none">
          <h3 className="flex justify-between gap-2 pb-3 font-bold px-3">
            <span>ตารางงานวันที่เลือก: {thaiDate(day)}</span>
            {/* <span className="shrink-0 text-sm">{chosen.length} งาน</span> */}
          </h3>
          {/* key: a new date starts scrolled to the top */}
          <div key={day} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-3">
            {chosen.length === 0 && <p className="py-6 text-center text-sm text-muted">ไม่มีงานในวันนี้</p>}
            {chosen.slice(0, shown).map((j) => <DayCard key={j.id} job={j} actions={actions(j.id)} />)}
          </div>
          {chosen.length > shown && (
            <div className="flex shrink-0 items-center justify-center px-3">
              <Button variant="secondary" className="flex items-center gap-2 w-full justify-center"
                onClick={() => setMore({ day, count: shown + step })}>
                แสดงเพิ่มอีก {Math.min(step, chosen.length - shown)} งาน
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/** One job in the day schedule. The left edge shows the status. */
function DayCard({ job: j, actions }: { job: Job; actions: RowAction[] }) {
  const state = states[stateOf(j)];
  return (
    <article title={state.label} className={`rounded-xl border border-l-4 border-line p-4 text-sm ${state.edge}`}>
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-md bg-soft px-2 py-1 text-xs font-bold">{j.teamName ?? "-"}</span>
          <span className="truncate text-muted">{j.timeSlot ?? "-"}</span>
        </div>
        <b className="shrink-0 text-base">{baht(j.totalAmount)}</b>
      </header>

      <p className="mt-3 text-base font-bold">{j.customerName}</p>
      <p className="mt-1 flex items-center gap-2 text-muted"><Phone size={14} className="shrink-0" />{j.customerPhone}</p>
      <p className="mt-1 flex items-start gap-2 text-muted"><MapPin size={14} className="mt-0.5 shrink-0" />{j.placeName ?? "-"}</p>

      <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-muted">
        {summary(j).map((line, i) => <li key={i}>{line}</li>)}
      </ul>

      <footer className="mt-4 flex items-center justify-between gap-2">
        <div className="flex flex-col items-start gap-1">
          <span className="text-muted">{j.jobNumber ? `#${j.jobNumber}` : "Draft"}</span>
          <EditedBadge changes={j.changes} />
        </div>
        <RowActions actions={actions} />
      </footer>
    </article>
  );
}