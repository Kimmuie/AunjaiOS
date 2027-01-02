"use client";

import { Copy, SquareText } from "lucide-react";
import { toBlob } from "html-to-image";
import { useEffect, useRef, useState } from "react";
import { PromotionCustomers } from "@/components/promotions/PromotionCustomers";
import { StampCardPreview } from "@/components/promotions/StampCardPreview";
import { promoStatuses, promoTypes, statusOf, type Promotion, type PromotionUsage } from "@/components/promotions/types";
import { itemTypes, thaiDate } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Pill } from "@/components/ui/Pill";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { authed } from "@/lib/session";

const names = (types: string[]) => types.map((t) => itemTypes[t]).join(", ");

/** Read-only view of one promotion and how it has been used. */
type Props = { promotion: Promotion; customerCode?: string; onClose: () => void }; // customerCode: opened from the customer page

export function PromotionViewModal({ promotion: p, customerCode, onClose }: Props) {
  const [usage, setUsage] = useState<PromotionUsage | null>(null);
  const [selected, setSelected] = useState(customerCode ?? "");
  const card = useRef<HTMLDivElement>(null);
  const isCard = p.promoType === "StampCard";

  useEffect(() => {
    authed<PromotionUsage>(`/promotions/${p.id}/usage`).then(setUsage, (e: Error) => toast(e.message));
  }, [p.id]);

  // Coming from the customer page: bring that customer's card into view.
  const loaded = usage !== null;
  useEffect(() => {
    if (loaded && customerCode) card.current?.scrollIntoView({ block: "nearest" });
  }, [loaded, customerCode]);

  // With nobody picked, the card shows whoever is furthest along.
  const customer = usage?.customers.find((c) => c.code === selected)
    ?? [...(usage?.customers ?? [])].sort((a, b) => b.stamps - a.stamps)[0];

  async function copy() {
    if (!card.current) return;
    // Always the full picture size (1700 wide), even when the card is small on a phone.
    const image = toBlob(card.current, { pixelRatio: 1700 / card.current.offsetWidth }).then((blob) => blob!);
    try {
      // The promise is handed over unresolved: Safari only allows a copy started by the click itself.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": image })]);
      toast("คัดลอกรูปแล้ว");
    } catch {
      try {
        // No clipboard (e.g. a phone on plain http): save the picture instead.
        const link = document.createElement("a");
        link.href = URL.createObjectURL(await image);
        link.download = `card-${customer!.code}.png`;
        link.click();
        URL.revokeObjectURL(link.href);
        toast("คัดลอกไม่ได้ จึงดาวน์โหลดรูปแทน");
      } catch {
        toast("สร้างรูปไม่สำเร็จ");
      }
    }
  }

  const status = promoStatuses[statusOf(p)];

  return (
    <Modal title="ดูรายละเอียดโปรโมชั่น" showClose onClose={onClose}
      badge={<Pill label={status.label} color={status.color} className="px-3 text-xs" />}>
      <div className="max-h-[75dvh] space-y-6 overflow-y-auto p-4 sm:p-6">
        <section className="space-y-5 rounded-xl border border-line p-4 sm:p-5">
          <SectionTitle icon={SquareText}>รายละเอียดโปรโมชั่น</SectionTitle>
          <div className="grid gap-5 px-1 sm:grid-cols-2">
            <Info label="ชื่อโปรโมชั่น">{p.name}</Info>
            <Info label="ประเภทโปรโมชั่น">{promoTypes[p.promoType]}</Info>
            <Info label="ประเภทบริการเงื่อนไขโปรโมชั่น" wide={!isCard}>{names(p.conditionTypes)}</Info>
            {isCard && <Info label="จำนวนที่ต้องสะสม">{p.stampGoal}</Info>}
            <Info label="ประเภทบริการที่ลด">{names(p.discountTypes)}</Info>
            <Info label="ส่วนลดสูงสุด">{p.discountValue.toLocaleString("en-US")}</Info>
            <Info label="ระยะเวลาโปรโมชั่น">{thaiDate(p.startDate)} - {thaiDate(p.endDate)}</Info>
            <Info label="หมายเหตุ">{p.note}</Info>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Total label="สิทธิ์ที่ถูกใช้ไปแล้ว" value={usage?.units} unit="เครื่อง" />
            <Total label="มูลค่าส่วนลดที่ให้ไปแล้ว" value={usage?.amount} unit="บาท" />
          </div>
        </section>

        <PromotionCustomers rows={usage?.customers ?? []} goal={p.stampGoal} isCard={isCard}
          selected={isCard ? customer?.code : undefined} startAt={customerCode} onSelect={setSelected} onLeave={onClose} />

        {isCard && customer && (
          <StampCardPreview ref={card} name={p.name} goal={p.stampGoal} discount={p.discountValue} note={p.note}
            endDate={p.endDate} customer={customer}
            action={<Button type="button" onClick={copy} className="flex items-center gap-2"><Copy size={16} />คัดลอกรูป</Button>} />
        )}
      </div>
    </Modal>
  );
}

function Info({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <p className="text-xs text-muted">{label}</p>
      <p className="wrap-break-word text-sm font-bold">{children}</p>
    </div>
  );
}

function Total({ label, value, unit }: { label: string; value?: number; unit: string }) {
  return (
    <div className="rounded-lg border border-line p-4 shadow-sm">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-3xl font-bold">{value?.toLocaleString("en-US") ?? "-"} <span className="text-sm font-normal text-muted">{unit}</span></p>
    </div>
  );
}