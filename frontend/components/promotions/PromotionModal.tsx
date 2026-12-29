"use client";

import { ClipboardCheck, SquareText } from "lucide-react";
import { useState } from "react";
import { cleaningTypes, promoTypes, stampOptions, type PromoType, type Promotion } from "@/components/promotions/types";
import { StampCardPreview } from "@/components/promotions/StampCardPreview";
import { Choices } from "@/components/jobs/Choices";
import { itemTypes, toOptions, today } from "@/components/jobs/types";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { MultiDropdown } from "@/components/ui/MultiDropdown";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";

type Props = { promotion?: Promotion; onClose: () => void; onSaved: () => void };

const services = toOptions(itemTypes);
const send = (path: string, method: string, body: unknown) =>
  authed(`/promotions${path}`, { method, body: JSON.stringify(body) });

/** A label above a control that is not a TextField. */
const Field = ({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) => (
  <div className={`text-sm font-semibold text-muted ${className ?? ""}`}>
    {label} <span className="text-red-text">*</span>
    <div className="mt-1">{children}</div>
  </div>
);

/** Create and edit a promotion. */
export function PromotionModal({ promotion, onClose, onSaved }: Props) {
  const [name, setName] = useState(promotion?.name ?? "");
  const [type, setType] = useState<PromoType>(promotion?.promoType ?? "StampCard");
  const [goal, setGoal] = useState(promotion?.promoType === "StampCard" ? promotion.stampGoal : 5);
  const [condition, setCondition] = useState(promotion?.conditionTypes ?? cleaningTypes);
  const [discounted, setDiscounted] = useState(promotion?.discountTypes ?? cleaningTypes);
  const [discount, setDiscount] = useState(promotion ? String(promotion.discountValue) : "");
  const [note, setNote] = useState(promotion?.note ?? "");
  const [startDate, setStart] = useState(promotion?.startDate ?? today());
  const [endDate, setEnd] = useState(promotion?.endDate ?? "");
  const [busy, setBusy] = useState(false);

  const isCard = type === "StampCard";

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    try {
      await work();
      toast("บันทึกแล้ว");
      onSaved();
      onClose();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!condition.length || !discounted.length) return toast("กรุณาเลือกประเภทบริการ");
    if (!(Number(discount) > 0)) return toast("ส่วนลดสูงสุดต้องมากกว่า 0");
    if (endDate < startDate) return toast("วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม");
    run(() => send(promotion ? `/${promotion.id}` : "", promotion ? "PUT" : "POST", {
      name, promoType: type, stampGoal: isCard ? goal : 1, discountValue: Number(discount),
      conditionTypes: condition, discountTypes: discounted, note, startDate, endDate,
    }));
  }

  async function setActive(isActive: boolean) {
    const word = isActive ? "เปิดใช้งาน" : "ปิดใช้งาน";
    if (await confirmAlert({ title: `${word}โปรโมชั่น?`, description: `${word} ${promotion!.name}`, confirmText: word }))
      await run(() => send(`/${promotion!.id}/active`, "PUT", { isActive }));
  }

  const title = promotion ? "แก้ไขโปรโมชั่น" : "สร้างโปรโมชั่นใหม่";

  return (
    <Modal title={title} showClose onClose={onClose}>
      <form onSubmit={submit}>
        <div className="max-h-[70dvh] space-y-4 overflow-y-auto p-6">
          <SectionTitle icon={SquareText}>รายละเอียดโปรโมชั่น</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="ชื่อโปรโมชั่น" required value={name} onChange={(e) => setName(e.target.value)} />
            <div className="text-sm font-semibold text-muted">
              ประเภทโปรโมชั่น
              <Choices className="mt-1 grid-cols-2" options={toOptions(promoTypes)} value={type} onChange={(v) => setType(v as PromoType)} />
            </div>
            <Field label="ประเภทบริการเงื่อนไขโปรโมชั่น">
              <MultiDropdown label="ประเภทบริการเงื่อนไขโปรโมชั่น" options={services} selected={condition} onChange={setCondition} />
            </Field>
            <Field label="จำนวนที่ต้องสะสม">
              {isCard ? (
                <Dropdown size="md" options={stampOptions} value={String(goal)} onChange={(v) => setGoal(Number(v))} />
              ) : (
                // สิทธิพิเศษ is used at once, so the count is locked
                <p className="rounded-lg border border-line bg-soft px-3 py-2.5 text-base font-normal">1</p>
              )}
            </Field>
            <Field label="ประเภทบริการที่ลด">
              <MultiDropdown label="ประเภทบริการที่ลด" options={services} selected={discounted} onChange={setDiscounted} />
            </Field>
            <TextField label="ส่วนลดสูงสุด" type="number" min={1} step="0.01" required value={discount} onChange={(e) => setDiscount(e.target.value)} />
            <div className="sm:col-span-2">
              <TextField label="หมายเหตุ" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <TextField label="วันที่เริ่ม" type="date" required value={startDate} onChange={(e) => setStart(e.target.value)} />
            <TextField label="วันที่สิ้นสุด" type="date" required min={startDate} value={endDate} onChange={(e) => setEnd(e.target.value)} />
          </div>

          {isCard && <StampCardPreview name={name} goal={goal} discount={Number(discount) || 0} note={note} endDate={endDate} />}
        </div>

        <footer className="flex justify-between gap-3 border-t border-line px-6 py-4">
          <div className="flex gap-2">
            {/* <Button variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
            {promotion && (
              <Button variant={promotion.isActive ? "danger" : "secondary"} disabled={busy} onClick={() => setActive(!promotion.isActive)}>
                {promotion.isActive ? "ปิดใช้งาน" : "เปิดใช้งาน"}
              </Button>
            )}
          </div>
          <Button type="submit" disabled={busy} className="flex items-center gap-2">บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}