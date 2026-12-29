"use client";

import { Eye, Pencil } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PromotionModal } from "@/components/promotions/PromotionModal";
import { PromotionViewModal } from "@/components/promotions/PromotionViewModal";
import { isNewlyExpired, markSeen, promoStatuses, promoTypes, statusOf, type Promotion } from "@/components/promotions/types";
import { thaiDate } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { DataList } from "@/components/ui/DataList";
import { Pill } from "@/components/ui/Pill";
import { authed } from "@/lib/session";

type Open = { promotion?: Promotion; readOnly?: boolean };

type Linked = { id: string; customer: string };

/** A link such as /promotions?promotion=..&customer=.. (from the customer page). */
function OpenFromLink({ onLink }: { onLink: (link: Linked) => void }) {
  const params = useSearchParams();
  const id = params.get("promotion");
  const customer = params.get("customer") ?? "";
  useEffect(() => {
    if (!id) return;
    onLink({ id, customer });
    window.history.replaceState(null, "", "/promotions"); // used once
  }, [id, customer, onLink]);
  return null;
}

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [open, setOpen] = useState<Open | null>(null); // the popup
  const [version, setVersion] = useState(0); // bump to reload
  const [link, setLink] = useState<Linked | null>(null);
  const linked = link && promotions.find((p) => p.id === link.id);

  useEffect(() => {
    authed<Promotion[]>("/promotions").then(setPromotions, (e: Error) => toast(e.message));
  }, [version]);

  // Opening a promotion counts as seeing that it expired.
  useEffect(() => { if (linked) markSeen(linked); }, [linked]);
  const show = (promotion: Promotion, readOnly = false) => {
    markSeen(promotion);
    setOpen({ promotion, readOnly });
  };

  return (
    <div className="space-y-4">
      <Suspense><OpenFromLink onLink={setLink} /></Suspense>
      <header>
        <h1 className="text-2xl font-bold">จัดการโปรโมชั่น</h1>
        <p className="text-sm text-muted">ระบบคำนวณสิทธิ์อัตโนมัติเฉพาะงานบริการ</p>
      </header>

      <DataList rows={promotions} rowKey={(p) => p.id}
        searchText={(p) => `${p.name} ${p.note} ${promoTypes[p.promoType]}`}
        filter={{ label: "สถานะ", match: (p, v) => statusOf(p) === v,
          options: Object.entries(promoStatuses).map(([value, s]) => ({ value, label: s.label })) }}
        add={{ label: "สร้างโปรโมชั่นใหม่", onClick: () => setOpen({}) }}
        actions={(p) => [
          { label: "ดูรายละเอียด", icon: Eye, onClick: () => show(p, true) },
          { label: "แก้ไข", icon: Pencil, onClick: () => show(p) },
        ]}
        columns={[
          { header: "ชื่อโปรโมชั่น", cell: (p) => (
            <span className="flex items-center gap-2">
              <b className="font-bold">{p.name}</b>
              {isNewlyExpired(p) && <span role="img" aria-label="เพิ่งหมดอายุ" className="size-2.5 shrink-0 rounded-full bg-red" />}
            </span>) },
          { header: "รายละเอียดโปรโมชั่น", cell: (p) => (
            <div className="min-w-64 whitespace-normal text-left font-normal">
              <b>{promoTypes[p.promoType]}</b>
              <p className="text-muted">{p.note}</p>
              <p className="text-muted">{thaiDate(p.startDate)} - {thaiDate(p.endDate)}</p>
            </div>) },
          { header: "สถานะ", cell: (p) => {
            const s = promoStatuses[statusOf(p)];
            return <Pill label={s.label} color={s.color} className="mx-auto w-fit px-4" />;
          } },
        ]} />

      {linked && (
        <PromotionViewModal key={`${link.id}${link.customer}`} promotion={linked} customerCode={link.customer}
          onClose={() => setLink(null)} />
      )}
      {open && (open.promotion && open.readOnly
        ? <PromotionViewModal promotion={open.promotion} onClose={() => setOpen(null)} />
        : <PromotionModal promotion={open.promotion} onClose={() => setOpen(null)} onSaved={() => setVersion((v) => v + 1)} />)}
    </div>
  );
}