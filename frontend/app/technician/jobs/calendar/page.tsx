"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { MonthCalendar } from "@/components/jobs/MonthCalendar";
import { today, type Job } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { useJobChanges } from "@/lib/useJobChanges";
import { fetchAll } from "@/lib/fetchAll";

/** Tapping a day goes back to the list, showing that day. */
function Calendar({ jobs }: { jobs: Job[] }) {
  const router = useRouter();
  const day = useSearchParams().get("date") || today();
  // replace: the phone's back button should not return to the calendar again
  return <MonthCalendar key={day} jobs={jobs} day={day} onSelect={(d) => router.replace(`/technician/jobs?date=${d}`)} />;
}

export default function TechnicianCalendarPage() {
  const [jobs, setJobs] = useState<Job[]>([]);

  useEffect(() => {
    fetchAll<Job>("/jobs").then(setJobs, (e: Error) => toast(e.message));
  }, []);
  useJobChanges(() => { fetchAll<Job>("/jobs").then(setJobs, () => {}); });

  return (
    // -m cancels the page padding, so the grid touches the screen edges like the design
    <div className="-m-4 md:m-0 md:mx-auto md:max-w-5xl">
      {/* Phones have the back arrow in the top bar. */}
      <Link href="/technician/jobs" className="hidden items-center gap-2 text-sm font-semibold md:flex"><ArrowLeft size={18} />กลับ</Link>
      <Suspense><Calendar jobs={jobs} /></Suspense>
    </div>
  );
}