"use client";

import { CalendarDays, List, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { Customer } from "@/components/customers/shared";
import { Appointment } from "@/components/jobs/Appointment";
import { CreateJobModal } from "@/components/jobs/CreateJobModal";
import { JobCalendar } from "@/components/jobs/JobCalendar";
import { ViewJobModal } from "@/components/jobs/ViewJobModal";
import { baht, byAppointment, byDate, deposit, states, statuses, stateOf, jobActions, summary, warrantyEnd, type Job, type JobDetail } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { useJobChanges } from "@/lib/useJobChanges";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataList } from "@/components/ui/DataList";
import { Dropdown } from "@/components/ui/Dropdown";
import { Pill } from "@/components/ui/Pill";
import { authed } from "@/lib/session";
import { EditedBadge } from "@/components/jobs/EditedBadge";
import { fetchAll } from "@/lib/fetchAll";
import { searchRank } from "@/lib/searchRank";
import { useToday } from "@/lib/useToday";

/** The API sends at most 100 rows per page, so keep asking until we have them all. */
// async function fetchAll<T>(path: string) {
//   const all: T[] = [];
//   for (let page = 1; ; page++) {
//     const r = await authed<{ items: T[]; totalCount: number }>(`${path}?page=${page}&pageSize=100`);
//     all.push(...r.items);
//     if (r.items.length === 0 || all.length >= r.totalCount) return all;
//   }
// }

const sorts: { value: string; label: string; compare: (a: Job, b: Job) => number }[] = [
  { value: "id-desc", label: "รหัสงาน (มากไปน้อย)", compare: (a, b) => (b.jobNumber ?? "~").localeCompare(a.jobNumber ?? "~") }, // drafts count as newest
  { value: "id-asc", label: "รหัสงาน (น้อยไปมาก)", compare: (a, b) => (a.jobNumber ?? "~").localeCompare(b.jobNumber ?? "~") },
  { value: "amount-desc", label: "ยอดเงิน (มากไปน้อย)", compare: (a, b) => b.totalAmount - a.totalAmount },
  { value: "amount-asc", label: "ยอดเงิน (น้อยไปมาก)", compare: (a, b) => a.totalAmount - b.totalAmount },
  { value: "time-asc", label: "เวลานัดหมาย (ก่อนไปหลัง)", compare: byAppointment(1) },
  { value: "time-desc", label: "เวลานัดหมาย (หลังไปก่อน)", compare: byAppointment(-1) },
  { value: "warranty-asc", label: "ประกันหมด (ใกล้สุดก่อน)", compare: byDate(warrantyEnd, 1) },
  { value: "warranty-desc", label: "ประกันหมด (ไกลสุดก่อน)", compare: byDate(warrantyEnd, -1) },
  { value: "due-asc", label: "กำหนดการอีกครั้ง (ใกล้สุดก่อน)", compare: byDate((j) => j.nextServiceDate, 1) },
  { value: "due-desc", label: "กำหนดการอีกครั้ง (ไกลสุดก่อน)", compare: byDate((j) => j.nextServiceDate, -1) },
];

/** A link such as /jobs?search=CUS-000001 (from the customer page). useSearchParams needs its own Suspense. */
function SearchFromLink({ onSearch }: { onSearch: (text: string) => void }) {
  const text = useSearchParams().get("search");
  useEffect(() => {
    if (text === null) return;
    onSearch(text);
    window.history.replaceState(null, "", "/jobs"); // used once, so going back to this page keeps your own filters
  }, [text, onSearch]);
  return null;
}

export default function JobsPage() {
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [teams, setTeams] = useState<{ id: string; teamName: string }[]>([]);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [search, setSearch] = useState("");
  const [team, setTeam] = useState("");
  const [status, setStatus] = useState("");
  // "Today" is only known in the browser, so the server renders an empty date.
  const now = useToday();
  const [pickedDay, setDay] = useState<string | null>(null); // null = not picked yet, "" = cleared
  const day = pickedDay ?? now; // shared by both views; "" shows every date in the list
  const [sort, setSort] = useState(sorts[0].value);
  const [daySort, setDaySort] = useState("time-asc"); // the calendar's day schedule starts in time order
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<JobDetail | null>(null);
  const [viewing, setViewing] = useState<JobDetail | null>(null);
  const [version, setVersion] = useState(0); // bump to reload

  // Shows every date of that customer, in the list view. useState keeps the function the same between renders.
  const [showSearch] = useState(() => (text: string) => {
    setView("list");
    setSearch(text);
    setDay("");
    setTeam("");
    setStatus("");
  });

  useEffect(() => {
    const fail = (e: Error) => toast(e.message);
    fetchAll<Job>("/jobs").then(setJobs, fail);
    fetchAll<Customer>("/customers").then(setCustomers, fail);
    authed<{ id: string; teamName: string }[]>("/teams").then(setTeams, fail);
  }, [version]);
  useJobChanges(() => { fetchAll<Job>("/jobs").then(setJobs, () => {}); });

  const load = (id: string, open: (job: JobDetail) => void) => authed<JobDetail>(`/jobs/${id}`).then(open, (e: Error) => toast(e.message));
  const edit = (job: JobDetail) => {
    if (customers.some((c) => c.id === job.customerId)) setEditing(job);
    else toast("กำลังโหลดข้อมูลลูกค้า กรุณาลองอีกครั้ง");
  };
  const actions = (id: string) => jobActions(() => load(id, setViewing), () => load(id, edit),
    (kind) => router.push(`/jobs/document?job=${id}&kind=${kind}`));

  const found = jobs
    .filter((j) => `${j.jobNumber ?? ""} ${j.customerCode ?? ""} ${j.customerName} ${j.customerPhone} ${j.placeName ?? ""} ${j.lineId ?? ""} ${j.facebook ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()))
    .filter((j) => (!team || j.teamName === team) && (!status || stateOf(j) === status));
  // The list and the number cards follow the date. With no date they show everything.
  const ofDay = jobs.filter((j) => !day || j.scheduledDate === day);
  const rank = (j: Job) => searchRank(search, j.customerName, j.customerCode, j.jobNumber);
  const rows = found
    .filter((j) => !day || j.scheduledDate === day)
    // While searching, matching names (or codes) come before matches in the address and so on.
    .sort((a, b) => rank(a) - rank(b) || sorts.find((s) => s.value === sort)!.compare(a, b));

  const cards = [
    { label: "งานบริการทั้งหมด", count: ofDay.length, color: "" },
    ...Object.entries(statuses).map(([key, s]) => ({ label: s.label, count: ofDay.filter((j) => stateOf(j) === key).length, color: s.text })),
  ];

  const filters = (
    <div className="flex flex-wrap items-stretch gap-2 2xl:flex-nowrap">
      <label className="flex min-w-40 flex-1 items-center gap-2 rounded-lg border border-line bg-page px-3">
        <Search size={16} className="shrink-0" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหารายการ" aria-label="ค้นหา"
          className="w-full min-w-0 bg-transparent py-2 text-sm outline-none" />
      </label>
      <Dropdown className="shrink-0" value={view === "list" ? sort : daySort} onChange={view === "list" ? setSort : setDaySort}
        title="เรียงตาม" options={sorts} />
      <Dropdown className="shrink-0" value={team} onChange={setTeam}
        title="ทีมช่าง" options={[{ value: "", label: "ทั้งหมด" }, ...teams.map((t) => ({ value: t.teamName, label: t.teamName }))]} />
      <Dropdown className="shrink-0" value={status} onChange={setStatus}
        title="สถานะ" options={[{ value: "", label: "ทั้งหมด" }, ...Object.entries(states).map(([value, s]) => ({ value, label: s.label }))]} />
      {view === "list" && (
        <div className="flex h-10.5 shrink-0 rounded-lg border border-line bg-page text-sm">
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} onClick={(e) => e.currentTarget.showPicker()}
            aria-label="วันที่นัดหมาย" className="h-full cursor-pointer rounded-lg bg-transparent px-3 outline-none" />
        </div>
      )}
      <div className="flex h-10.5 shrink-0 rounded-lg bg-page border border-line p-1">
        {([["list", List, "มุมมองรายการ"], ["calendar", CalendarDays, "มุมมองปฏิทิน"]] as const).map(([v, Icon, label]) => (
          <button key={v} type="button" onClick={() => setView(v)} aria-label={label} aria-pressed={view === v}
            className={`flex cursor-pointer items-center rounded-md px-3 ${view === v ? "bg-navy text-white" : "hover:bg-soft"}`}>
            <Icon size={16} />
          </button>
        ))}
      </div>
      <Button onClick={() => setCreating(true)} className="flex h-10.5 shrink-0 items-center gap-2 whitespace-nowrap"><Plus size={16} /><span><span className="hidden 2xl:inline">เปิด</span>ใบงานใหม่</span></Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <Suspense><SearchFromLink onSearch={showSearch} /></Suspense>
      <div>
        <h1 className="text-2xl font-bold">รายการงานบริการ</h1>
        <p className="text-sm text-muted">ศูนย์ติดตามและจ่ายงานบริการช่างแอร์ ตรวจสอบสถานะงาน</p>
      </div>

      {view === "list" && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {cards.map((c) => (
            <Card key={c.label}>
              <p className="text-xs text-muted">{c.label}</p>
              <p className={`text-2xl font-bold ${c.color}`}>{c.count} <span className="text-xs font-normal">งาน</span></p>
            </Card>
          ))}
        </div>
      )}

      {view === "calendar" ? (
        <>
          <Card className="p-3!">{filters}</Card>
          <JobCalendar jobs={found} day={day || now} onDayChange={(d) => setDay(d === now ? null : d)} compare={sorts.find((s) => s.value === daySort)!.compare} actions={actions} />
        </>
      ) : (
        <DataList top={filters} rows={rows} rowKey={(j) => j.id} searchText={() => ""} pageSize={15}
          columns={[
            { header: "รหัสงาน", cell: (j) => ( <div className="flex flex-col items-start gap-1">{j.jobNumber ? `#${j.jobNumber}` : "Draft"} <EditedBadge changes={j.changes} /></div>) },
            { header: "ข้อมูลลูกค้า", cell: (j) => (
              <div className="w-40 whitespace-normal text-left font-normal">
                <Link href={`/customers?search=${encodeURIComponent(j.customerCode)}`} className="font-bold underline underline-offset-4">{j.customerName}</Link>
                <p className="text-muted">{j.placeName}</p>
                <p className="text-muted">รหัส: #{j.customerCode}</p>
                <p className="text-muted">โทร: {j.customerPhone}</p>
                {j.lineId && <p className="text-muted">LINE: {j.lineId}</p>}
                {j.facebook && <p className="text-muted">FB: {j.facebook}</p>}
              </div>) },
            { header: "ประเภทบริการ", cell: (j) => <ul className="min-w-48 list-disc whitespace-normal pl-4 text-left font-normal">{summary(j).map((line, i) => <li key={i}>{line}</li>)}</ul> },
            { header: "นัดหมาย", cell: (j) => <Appointment job={j} showDate={!day} /> },
            { header: "สถานะ", cell: (j) => <Pill {...states[stateOf(j)]} /> },
            { header: "ยอดเงิน", cell: (j) => (
              <div>{baht(j.totalAmount)}{deposit(j) > 0 && <p className="text-xs font-normal text-muted">มัดจำ {baht(deposit(j))}</p>}</div>) },
          ]}
          actions={(j) => actions(j.id)} actionColumns={2} />
      )}

      {viewing && <ViewJobModal job={viewing} customer={customers.find((c) => c.id === viewing.customerId)} onClose={() => setViewing(null)} />}
      {(creating || editing) && <CreateJobModal job={editing ?? undefined} customers={customers} teams={teams}
        onClose={() => { setCreating(false); setEditing(null); }} onSaved={() => setVersion((v) => v + 1)} />}
    </div>
  );
}