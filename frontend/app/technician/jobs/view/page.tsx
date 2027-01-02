"use client";

import { ArrowLeft, CircleAlert, CircleCheck, ClipboardList, CreditCard, Download, Map, Pencil, Receipt } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { Customer } from "@/components/customers/shared";
import { DocumentSheet } from "@/components/documents/DocumentSheet";
import { documentFileName, downloadPdf } from "@/components/documents/pdf";
import type { BusinessProfile, Note } from "@/components/documents/shared";
import { JobTotals } from "@/components/jobs/JobTotals";
import { acTypes, costTitles, itemTypes, statuses, type JobDetail, type JobStatus } from "@/components/jobs/types";
import { CustomerCard } from "@/components/technician/CustomerCard";
import { cashText, cashTitle } from "@/components/technician/messages";
import { PaymentCard } from "@/components/technician/PaymentCard";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { RowList } from "@/components/ui/RowList";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { useJobChanges } from "@/lib/useJobChanges";
import { useSetPageHeader } from "@/lib/pageHeader";
import { authed } from "@/lib/session";
import { useToday } from "@/lib/useToday";

type Receipts = { customer: Pick<Customer, "type" | "name" | "taxId" | "companyAddress" | "contactPhone">; seller: BusinessProfile; notes: Note[] };

export default function TechnicianJobPage() {
  // useSearchParams is only known in the browser, so Next needs a Suspense around it.
  return <Suspense fallback={<Loading />}><Loader /></Suspense>;
}

function Loader() {
  const id = useSearchParams().get("id") ?? "";
  return <JobView key={id} id={id} />; // key: another job starts with empty state
}

const Loading = () => <p className="flex min-h-[60dvh] items-center justify-center text-sm text-muted">กำลังโหลด…</p>;

function JobView({ id }: { id: string }) {
  const [job, setJob] = useState<JobDetail>();
  const [receipt, setReceipt] = useState<Receipts>();
  const [busy, setBusy] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [hasCards, setHasCards] = useState(false);
  const today = useToday();
  useSetPageHeader("Job Details", job ? `#${job.jobNumber}` : "กำลังโหลด…", "/technician/jobs");

  const cardsPage = `/technician/jobs/cards?id=${id}`;
  // An extra: if it fails, the job page still works.
  const loadCards = () => authed<unknown[]>(`/jobs/${id}/stamp-cards`).then((cards) => cards.length > 0, () => false);

  // Runs again each time the page is shown, so it is fresh after editing.
  useEffect(() => {
    const fail = (e: Error) => toast(e.message);
    authed<JobDetail>(`/jobs/${id}`).then(setJob, fail);
    authed<Receipts>(`/jobs/${id}/receipt`).then(setReceipt, fail);
    loadCards().then(setHasCards);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps -- loadCards only uses id

  // The office may change this job while it is open.
  useJobChanges(() => { authed<JobDetail>(`/jobs/${id}`).then(setJob, () => {}); });

  if (!job) return <Loading />;

  async function changeStatus(status: JobStatus) {
    setBusy(true);
    let saved = false;
    try {
      setJob(await authed<JobDetail>(`/jobs/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }));
      saved = true;
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
    return saved;
  }

  async function finish() {
    if (job!.items.some((i) => i.unitPrice === 0)) return toast("มีรายการที่ยังไม่มีราคา กรุณาแจ้งเจ้าของร้าน");
    if (await confirmAlert({ title: "ยืนยันว่าเก็บเงินจากลูกค้าครบแล้ว?", description: `${cashText}`, confirmText: "จบงาน" })) {
      // A customer who collects stamps: show their cards right after the job is finished.
      if (await changeStatus("Completed") && await loadCards()) {
        setHasCards(true);
        router.push(cardsPage);
      }
    }
  }

  async function report() {
    if (await confirmAlert({
      title: "รายงานปัญหา",
      description: "กรุณาติดต่อเจ้าของร้านก่อนกดยืนยัน\nเมื่อยืนยัน สถานะงานจะเปลี่ยนเป็น “มีปัญหา”",
    })) await changeStatus("Problem");
  }

  async function download() {
    setBusy(true);
    try {
      await downloadPdf(sheet.current!, documentFileName("Receipt", job!.jobNumber));
    } catch {
      toast("สร้างไฟล์ PDF ไม่สำเร็จ");
    }
    setBusy(false);
  }

  const leader = job.canChangeStatus; // the server decides: team leader, and the job is not finished
  // Start, finish and report work only on the appointment day (the server checks this too).
  const isToday = job.scheduledDate === today;
  const map = job.googleMapsUrl?.startsWith("http") ? job.googleMapsUrl : null;
  const rows = [
    ...job.items.map((i) => ({
      key: i.id, title: itemTypes[i.itemType], note: i.note,
      fields: [["ประเภท", i.acType && acTypes[i.acType]], ["ขนาด", i.btu && `${i.btu.toLocaleString()} BTU`],
        ["ยี่ห้อ", i.brand], ["รุ่น", i.model], ["จำนวน", `${i.qty} เครื่อง`]] as [string, React.ReactNode][],
    })),
    ...job.adjustments.filter((a) => a.adjType === "ExtraCharge").map((a) => ({
      key: a.id, title: costTitles.ExtraCharge, note: a.note,
      fields: [["รายละเอียด", a.description], ["ราคา/หน่วย", a.unitPrice.toLocaleString()], ["จำนวน", a.qty]] as [string, React.ReactNode][],
    })),
  ];

  // The page fills the screen (minus phone header and page padding), so the buttons stay at the bottom.
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-6.25rem)] w-full max-w-2xl flex-col gap-4 md:min-h-[calc(100dvh-3rem)]">
      {/* Phones have the back arrow and job number in the top bar. */}
      <div className="hidden items-center gap-3 md:flex">
        <Link href="/technician/jobs" aria-label="กลับ" className="rounded-lg p-2 hover:bg-soft"><ArrowLeft /></Link>
        <div>
          <h1 className="text-2xl font-bold">Job Details</h1>
          <p className="text-sm text-muted">#{job.jobNumber}</p>
        </div>
      </div>

      <CustomerCard job={job} action={
        <Button variant="secondary" aria-label="เปิด Google Map" title={map ? "เปิด Google Map" : "ไม่มีแผนที่"} disabled={!map} className="shrink-0 p-2.5"
          onClick={() => window.open(map!, "_blank", "noopener,noreferrer")}><Map size={18} /></Button>}>
        <div className="flex items-center gap-2 text-sm text-muted"><CircleCheck size={16} />สถานะงาน: <Pill {...statuses[job.status]} className="inline-flex" /></div>
        {leader && !isToday && (job.status === "Pending" || job.status === "InProgress") &&
          <p className="text-xs text-muted">เริ่มงาน จบงาน หรือรายงานปัญหาได้ในวันนัดหมายเท่านั้น</p>}
      </CustomerCard>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <SectionTitle icon={ClipboardList}>ภาระงาน</SectionTitle>
          {job.canEditWork && (
            <Link href={`/technician/jobs/edit?id=${job.id}`} className="flex items-center gap-1.5 rounded-lg border border-line bg-soft px-3 py-2 text-sm font-semibold text-muted hover:bg-line">
              <Pencil size={14} />แก้ไข
            </Link>
          )}
        </div>
        {rows.length === 0 && <p className="text-center text-sm text-muted">ไม่มีรายการ</p>}
        <RowList mode="view" rows={rows} rowTitle={(r) => r.title} fields={(r) => r.fields} note={(r) => r.note} />
      </Card>

      <Card className="space-y-3">
        <SectionTitle icon={Receipt}>สรุปประมาณการค่าบริการและการชำระเงิน</SectionTitle>
        <JobTotals job={job} />
        <Button variant="secondary" className="flex w-full items-center justify-center gap-2 py-3" disabled={!receipt || busy} onClick={download}>
          <Download size={16} />ดาวน์โหลดใบเสร็จ (PDF)
        </Button>
      </Card>

      {receipt && job.status === "InProgress" && <PaymentCard seller={receipt.seller} />}

      {/* The leader's next step is always in reach at the bottom of the screen. */}
      {leader && isToday && (job.status === "Pending" || job.status === "InProgress") && (
        <div className="sticky bottom-0 -mx-4 -mb-4 mt-auto space-y-1 border-t border-line bg-page p-4 md:-mx-6 md:-mb-6">
          {job.status === "Pending" ? (
            <Button className="w-full py-3 text-base" disabled={busy} onClick={() => changeStatus("InProgress")}>เริ่มดำเนินการ</Button>
          ) : (
            <>
              <Button className="w-full py-3 text-base" disabled={busy} onClick={finish}>จบงาน</Button>
              <button type="button" disabled={busy} onClick={report} className="flex w-full cursor-pointer items-center justify-center gap-2 py-2 text-sm font-semibold disabled:opacity-50">
                <CircleAlert size={16} />รายงานปัญหา / ขออะไหล่เพิ่ม
              </button>
            </>
          )}
        </div>
      )}

      {/* A full-size copy of the receipt waits off screen: it is what becomes the PDF. */}
      {receipt && (
        <div ref={sheet} aria-hidden className="fixed top-0" style={{ left: -10000 }}>
          <DocumentSheet kind="Receipt" job={job} customer={{ ...receipt.customer, contactPhone: "" }} seller={receipt.seller} notes={receipt.notes} />
        </div>
      )}
    </div>
  );
}