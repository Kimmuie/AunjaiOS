"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import type { BusinessProfile, CustomerType } from "@/components/documents/shared";
import { StampCardPreview } from "@/components/promotions/StampCardPreview";
import { toast } from "@/components/ui/Alert";
import { useSetPageHeader } from "@/lib/pageHeader";
import { authed } from "@/lib/session";
import type { JobDetail } from "@/components/jobs/types";

type StampCard = {
  promotionId: string; name: string; stamps: number; goal: number; discount: number; note: string; endDate: string;
  code: string; customerName: string; address: string; type: CustomerType;
};

export default function JobStampCardsPage() {
  // useSearchParams is only known in the browser, so Next needs a Suspense around it.
  return <Suspense fallback={<Loading />}><Loader /></Suspense>;
}

function Loader() {
  const id = useSearchParams().get("id") ?? "";
  return <Cards key={id} id={id} />;
}

const Loading = () => <p className="flex min-h-[60dvh] items-center justify-center text-sm text-muted">กำลังโหลด…</p>;

/** The customer's stamp cards after this job, for the technician to see or show. */
function Cards({ id }: { id: string }) {
  const [data, setData] = useState<{ job: JobDetail; seller: BusinessProfile; cards: StampCard[] }>();
  const back = `/technician/jobs/view?id=${id}`;
  const number = data ? `#${data.job.jobNumber}` : "กำลังโหลด…";
  useSetPageHeader("Job Details", number, back);

  useEffect(() => {
    Promise.all([
      authed<JobDetail>(`/jobs/${id}`),
      authed<{ seller: BusinessProfile }>(`/jobs/${id}/receipt`),
      authed<StampCard[]>(`/jobs/${id}/stamp-cards`),
    ]).then(([job, receipt, cards]) => setData({ job, seller: receipt.seller, cards }), (e: Error) => toast(e.message));
  }, [id]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      {/* Phones have the back arrow and job number in the top bar. */}
      <div className="hidden items-center gap-3 md:flex">
        <Link href={back} aria-label="กลับ" className="rounded-lg p-2 hover:bg-soft"><ArrowLeft /></Link>
        <div>
          <h1 className="text-2xl font-bold">Job Details</h1>
          <p className="text-sm text-muted">{number}</p>
        </div>
      </div>

      {!data ? <Loading /> : data.cards.length === 0 ? <p className="text-center text-sm text-muted">ไม่มีบัตรสะสม</p> :
        data.cards.map((c) => (
          <StampCardPreview key={c.promotionId} seller={data.seller} name={c.name} goal={c.goal} discount={c.discount}
            note={c.note} endDate={c.endDate}
            customer={{ code: c.code, name: c.customerName, address: c.address, phone: "", stamps: c.stamps, type: c.type }} />
        ))}
    </div>
  );
}
