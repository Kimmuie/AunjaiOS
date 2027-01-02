"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { byAppointment, states, stateOf, thaiDate, today, type Job } from "@/components/jobs/types";
import { JobCard } from "@/components/technician/JobCard";
import { toast } from "@/components/ui/Alert";
import { useJobChanges } from "@/lib/useJobChanges";
import { Dropdown } from "@/components/ui/Dropdown";
import { fetchAll } from "@/lib/fetchAll";
import { useToday } from "@/lib/useToday";

const statusOrder = ["InProgress", "Pending", "Problem", "Completed", "Draft"];

/** The calendar comes back with ?date=. useSearchParams needs its own Suspense. */
function DateFromLink({ onDate }: { onDate: (date: string) => void }) {
  const date = useSearchParams().get("date");
  useEffect(() => {
    if (date === null) return;
    onDate(date === today() ? "" : date); // "" keeps following today
    window.history.replaceState(null, "", "/technician/jobs"); // used once
  }, [date, onDate]);
  return null;
}

export default function TechnicianJobsPage() {
  const [jobs, setJobs] = useState<Job[]>();
  const [status, setStatus] = useState("");
  const router = useRouter();
  // "Today" is only known in the browser, so the server renders an empty date.
  const now = useToday();
  const [picked, setPicked] = useState(""); // "" = today
  const day = picked || now;

  // The API already limits a technician to their own teams' jobs.
  useEffect(() => {
    fetchAll<Job>("/jobs").then(setJobs, (e: Error) => toast(e.message));
  }, []);
  useJobChanges(() => { fetchAll<Job>("/jobs").then(setJobs, () => {}); });

  const shown = (jobs ?? [])
    .filter((j) => j.scheduledDate === day && (!status || stateOf(j) === status))
    // All: grouped by status, earliest first. One status: by time, and finished jobs latest first.
    .sort((a, b) => status
      ? byAppointment(status === "Completed" ? -1 : 1)(a, b)
      : statusOrder.indexOf(stateOf(a)) - statusOrder.indexOf(stateOf(b)) || byAppointment(1)(a, b));

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Suspense><DateFromLink onDate={setPicked} /></Suspense>
      <h1 className="hidden text-2xl font-bold md:block">รายการงานบริการ</h1>

      <div className="grid grid-cols-2 gap-3 md:max-w-xl">
        <Link href={`/technician/jobs/calendar?date=${day}`}
          className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2.5 text-sm">
          <span className="truncate"><span className="text-muted">นัดหมาย: </span>{day && (day === now ? "วันนี้" : thaiDate(day))}</span>
          <CalendarDays size={16} className="shrink-0" />
        </Link>
        <Dropdown value={status} onChange={setStatus} title="สถานะ" className="[&>button]:bg-white"
          options={[{ value: "", label: "ทั้งหมด" }, ...Object.entries(states).filter(([v]) => v !== "Draft").map(([value, s]) => ({ value, label: s.label }))]} />
      </div>

      {!jobs ? <p className="py-20 text-center text-sm text-muted">กำลังโหลด…</p>
        : shown.length === 0 ? <p className="py-20 text-center text-sm text-muted">ไม่มีงาน</p>
          : (
            <div className="grid gap-4 lg:grid-cols-2">
              {shown.map((j) => <JobCard key={j.id} job={j} onView={() => router.push(`/technician/jobs/view?id=${j.id}`)} />)}
            </div>
          )}
    </div>
  );
}