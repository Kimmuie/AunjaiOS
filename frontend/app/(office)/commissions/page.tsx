"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { ExpenseCard } from "@/components/commissions/ExpenseCard";
import { TeamCard } from "@/components/commissions/TeamCard";
import type { CommissionDay } from "@/components/commissions/types";
import { toast } from "@/components/ui/Alert";
import { today } from "@/components/jobs/types";
import type { Staff } from "@/components/teams/types";
import { authed } from "@/lib/session";

const noSubscribe = () => () => {};

/** A link such as /commissions?date=2026-12-29 (from the finance page). useSearchParams needs its own Suspense. */
function DateFromLink({ onDate }: { onDate: (date: string) => void }) {
  const date = useSearchParams().get("date");
  useEffect(() => {
    if (date === null) return;
    onDate(date);
    window.history.replaceState(null, "", "/commissions"); // used once, so coming back keeps your own date
  }, [date, onDate]);
  return null;
}

export default function CommissionsPage() {
  // "Today" is only known in the browser, so the server renders an empty date.
  const now = useSyncExternalStore(noSubscribe, today, () => "");
  const [pickedDay, setDay] = useState("");
  const date = pickedDay || now;
  const [data, setData] = useState<CommissionDay | null>(null);
  const [version, setVersion] = useState(0); // bump to reload
  const [technicians, setTechnicians] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    authed<{ items: Staff[] }>("/users?pageSize=100").then(
      (r) => setTechnicians(r.items.filter((u) => u.role === "Technician")
        .map((u) => ({ value: u.id, label: u.nickname || u.fullName }))),
      (e: Error) => toast(e.message));
  }, []);

  useEffect(() => {
    if (!date) return;
    let current = true; // ignore a slow answer for a date that is no longer chosen
    authed<CommissionDay>(`/commissions/${date}`).then(
      (d) => current && setData(d),
      (e: Error) => current && toast(e.message));
    return () => { current = false; };
  }, [date, version]);

  const reload = () => setVersion((v) => v + 1);
  const shown = data?.date === date ? data : null;

  return (
    <div className="space-y-4">
      <Suspense><DateFromLink onDate={setDay} /></Suspense>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">อนุมัติค่าคอมมิชชั่นและค่าใช้จ่าย</h1>
          <p className="text-sm text-muted">ตรวจสอบและอนุมัติส่วนแบ่งค่าคอมมิชชั่นทีมช่างรายวันอย่างโปร่งใส</p>
        </div>
        <label className="flex items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm">
          <input type="date" value={date} onChange={(e) => setDay(e.target.value)} onClick={(e) => e.currentTarget.showPicker()}
            className="cursor-pointer bg-transparent py-2 outline-none" />
        </label>
      </header>

      {!shown ? (
        <p className="flex min-h-[60dvh] items-center justify-center text-sm text-muted">กำลังโหลด…</p>
      ) : shown.expenses.length + shown.teams.length === 0 ? (
        <p className="flex min-h-[60dvh] items-center justify-center text-center text-sm text-muted">ไม่มีรายการของวันนี้</p>
      ) : (
        <>
          {shown.expenses.map((c) => (
            <ExpenseCard key={`${date}-${c.approved}`} card={c} date={date} onChanged={reload} />
          ))}
          {shown.teams.map((c) => (
            <TeamCard key={`${date}-${c.teamId}-${c.approved}`} card={c} date={date} technicians={technicians} onChanged={reload} />
          ))}
        </>
      )}
    </div>
  );
}