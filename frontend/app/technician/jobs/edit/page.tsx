"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { JobDetail } from "@/components/jobs/types";
import { costRows, itemRows, usePricing, workBody, WorkRows, type Cost, type Item } from "@/components/jobs/WorkRows";
import { CustomerCard } from "@/components/technician/CustomerCard";
import { editText, editTitle } from "@/components/technician/messages";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useSetPageHeader } from "@/lib/pageHeader";
import { authed } from "@/lib/session";

// A team leader only works with extra charges.
const extraRows = (job: JobDetail) => costRows(job).filter((c) => c.kind === "ExtraCharge");

export default function TechnicianEditJobPage() {
  return <Suspense><Loader /></Suspense>;
}

function Loader() {
  const id = useSearchParams().get("id") ?? "";
  return <EditJob key={id} id={id} />;
}

function EditJob({ id }: { id: string }) {
  const router = useRouter();
  const [job, setJob] = useState<JobDetail>();
  const [items, setItems] = useState<Item[]>([]);
  const [costs, setCosts] = useState<Cost[]>([]);
  const pricing = usePricing();
  const [busy, setBusy] = useState(false);
  const back = `/technician/jobs/view?id=${id}`;
  useSetPageHeader("Job Details", job ? `#${job.jobNumber}` : "กำลังโหลด…", back);

  // Runs again each time the page is shown, so an abandoned edit is not kept.
  useEffect(() => {
    authed<JobDetail>(`/jobs/${id}`).then((j) => {
      setJob(j);
      setBusy(false);
      setItems(itemRows(j));
      setCosts(extraRows(j));
    }, (e: Error) => toast(e.message));
  }, [id]);

  if (!job) return <p className="flex min-h-[60dvh] items-center justify-center text-sm text-muted">กำลังโหลด…</p>;
  if (!job.canEditWork) return <p className="py-20 text-center text-sm text-muted">เฉพาะหัวหน้าทีมแก้ไขได้ เมื่อสถานะกำลังดำเนินการ</p>;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (items.some(pricing.badSize)) return toast("ขนาด BTU ไม่ถูกต้อง กรุณาตรวจสอบรายการงานบริการ");
    const body = JSON.stringify(workBody(items, costs, pricing));
    const saved = JSON.stringify(workBody(itemRows(job!), extraRows(job!), pricing));
    if (body === saved) return router.replace(back); // nothing changed: nothing to save or warn about
    if (!(await confirmAlert({ title: editTitle, description: editText, confirmText: "บันทึก" }))) return;
    setBusy(true);
    try {
      await authed(`/jobs/${id}/work`, { method: "PUT", body });
      toast("บันทึกการแก้ไขแล้ว");
      router.replace(back);
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
    }
  }

  return (
    // Enter in a text box must not save by accident
    <form onSubmit={save} onKeyDown={(e) => e.key === "Enter" && e.target instanceof HTMLInputElement && e.preventDefault()}
      className="mx-auto max-w-2xl space-y-5">
      <Link href={back} className="hidden items-center gap-2 text-sm font-semibold md:flex"><ArrowLeft size={18} />กลับ</Link>
      <CustomerCard job={job} />

      <WorkRows items={items} onItems={setItems} costs={costs} onCosts={setCosts} pricing={pricing} extraOnly />

      <Button type="submit" className="w-full py-3 text-base" disabled={busy}>บันทึก</Button>
    </form>
  );
}