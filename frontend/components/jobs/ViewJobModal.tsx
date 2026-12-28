"use client";

import { Calendar, NotepadText, Receipt, User } from "lucide-react";
import { coordinates, MapCard, typeLabel, type Customer } from "@/components/customers/shared";
import { Modal } from "@/components/ui/Modal";
import { Pill } from "@/components/ui/Pill";
import { acTypes, baht, describe, itemTypes, states, type JobDetail } from "./types";

const typedPrice = ["Repair", "BuyInstall", "BuyBack"]; // types whose price was typed by hand, so it is shown per row
const costTitles = { Deposit: "เก็บค่ามัดจำ", Discount: "ส่วนลด", ExtraCharge: "ค่าใช้จ่ายเพิ่มเติม" };

/** Read-only view of one job. */
export function ViewJobModal({ job, customer, onClose }: { job: JobDetail; customer?: Customer; onClose: () => void }) {
  const url = job.googleMapsUrl ?? "";
  const point = job.lat !== null && job.lng !== null ? { lat: job.lat, lng: job.lng } : null;
  const pin = point ?? coordinates(url);
  const at = pin && `${pin.lat}, ${pin.lng}`;
  const [year, month, date] = job.scheduledDate.split("-");

  // The server owns the total. Whatever it holds above the rows is the VAT.
  const lines = [
    ...job.items.map((i) => ({ key: i.id, label: describe(i), amount: (i.itemType === "BuyBack" ? -1 : 1) * i.lineTotal, unpriced: i.unitPrice === 0 })),
    ...job.adjustments.filter((a) => a.adjType !== "Deposit").map((a) => ({ key: a.id, label: `[${costTitles[a.adjType]}] ${a.description}`,
      amount: (a.adjType === "Discount" ? -1 : 1) * a.unitPrice * a.qty, unpriced: false })),
  ];
  const vat = Math.round((job.totalAmount - Math.max(0, lines.reduce((sum, l) => sum + l.amount, 0))) * 100) / 100;
  if (vat > 0) lines.push({ key: "vat", label: "ภาษีมูลค่าเพิ่ม (VAT 7%)", amount: vat, unpriced: false });
  lines.push(...job.adjustments.filter((a) => a.adjType === "Deposit")
    .map((a) => ({ key: a.id, label: `[${costTitles.Deposit}]`, amount: -a.unitPrice * a.qty, unpriced: false })));

  return (
    <Modal title="ดูรายละเอียดใบงานบริการ" subtitle={`#${job.jobNumber ?? "Draft"}`} showClose onClose={onClose}>
      <div className="max-h-[75dvh] space-y-5 overflow-y-auto p-4 sm:p-6">
        <Section icon={User} title="ข้อมูลลูกค้าและการติดต่อ">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-4">
              <Info label="ชื่อ-นามสกุล">{job.customerName}</Info>
              <Info label="เบอร์โทรศัพท์">{job.customerPhone}</Info>
              <Info label="สถานที่">{job.placeName ?? "-"}</Info>
              <Info label="Google Maps URL">{url || "-"}</Info>
            </div>
            <div className="space-y-4">
              <Info label="ประเภทลูกค้า">{customer ? typeLabel[customer.type] : "-"}</Info>
              <Info label="&nbsp;"><MapCard address={job.placeName ?? ""} url={url} /></Info>
            </div>
          </div>
        </Section>

        <Section icon={NotepadText} title="รายละเอียดงานบริการและเครื่องปรับอากาศ">
          {job.items.length === 0 && <Empty />}
          {job.items.map((i, index) => (
            <Row key={i.id} number={index + 1} title={itemTypes[i.itemType]} edited={i.edited} note={i.note} values={[
              ["ประเภท", i.acType && acTypes[i.acType]],
              ["ขนาด", i.btu && `${i.btu.toLocaleString()} BTU`],
              ["ยี่ห้อ", i.brand],
              ["รุ่น", i.model],
              ["จำนวน", `${i.qty} เครื่อง`],
              ["ราคา", typedPrice.includes(i.itemType) && i.unitPrice.toLocaleString()],
            ]} />
          ))}
        </Section>

        <Section icon={NotepadText} title="รายละเอียดค่าใช้จ่าย">
          {job.adjustments.length === 0 && <Empty />}
          {job.adjustments.map((a, index) => (
            <Row key={a.id} number={index + 1} title={costTitles[a.adjType]} note={a.note} values={[
              ["รายละเอียด", a.adjType !== "Deposit" && a.description],
              [a.adjType === "ExtraCharge" ? "ราคาต่อหน่วย" : "ราคา", a.unitPrice.toLocaleString()],
              ["จำนวน", a.adjType === "ExtraCharge" && String(a.qty)],
            ]} />
          ))}
        </Section>

        <Section icon={Calendar} title="กำหนดการนัดหมายและมอบหมายทีมช่าง">
          <div className="grid gap-4 sm:grid-cols-2">
            <Info label="วันที่นัดหมาย">{`${month} / ${date} / ${year}`}</Info>
            <Info label="ช่วงเวลาเข้าบริการ">{job.timeSlot ?? "-"}</Info>
            <Info label="ทีมช่างผู้รับผิดชอบ">{job.teamName ?? "-"}</Info>
            <Info label="สถานะงาน"><Pill {...states[job.draftStatus === "Draft" ? "Draft" : job.status]} className="inline-flex" /></Info>
          </div>
        </Section>

        <Section icon={Receipt} title="สรุปประมาณการค่าบริการและการชำระเงิน">
          <div className="space-y-2 border-t border-line pt-3 text-sm">
            {lines.length === 0 && <Empty />}
            {lines.map((l) => (
              <p key={l.key} className="flex justify-between gap-3">
                <span className="truncate">{l.label}</span>
                <b className={l.amount < 0 ? "text-green-text" : ""}>{l.unpriced ? "รอกำหนดราคา" : `${l.amount < 0 ? "-" : ""}${baht(Math.abs(l.amount))}`}</b>
              </p>
            ))}
            <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-lg font-bold">
              <p>ยอดรวมสุทธิโดยประมาณ<br />(Total Estimate)</p>
              <p className="text-2xl">{baht(job.balanceDue)}</p>
            </div>
          </div>
        </Section>
      </div>
    </Modal>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof User; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-line p-4 shadow-sm">
      <h3 className="flex items-center gap-2 font-bold"><Icon size={18} />{title}</h3>
      {children}
    </section>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="text-sm">
      <p className="text-xs text-muted">{label}</p>
      <div className="wrap-break-word font-bold truncate whitespace-normal">{children}</div>
    </div>
  );
}

/** One numbered row. A value that is empty or false is left out. */
function Row({ number, title, edited, values, note }: {
  number: number; title: string; edited?: boolean; note: string | null;
  values: [string, string | number | false | null][];
}) {
  return (
    <div className="space-y-2 rounded-xl border border-l-4 border-line border-l-yellow px-4 py-3 text-sm shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-6 items-center justify-center rounded-full bg-yellow text-xs font-bold">{number}</span>
          <b className="text-base">{title}</b>
          {edited && <span className="rounded border border-yellow bg-yellow-soft px-2 py-0.5 text-xs font-semibold text-yellow-text">ถูกแก้ไข</span>}
        </div>
        <div className="flex flex-wrap gap-x-4">
          {values.filter(([, value]) => value).map(([label, value]) => <p key={label}><span className="text-muted">{label}: </span><b>{value}</b></p>)}
        </div>
      </div>
      {note && <p><b>หมายเหตุ:</b> {note}</p>}
    </div>
  );
}

const Empty = () => <p className="text-center text-sm text-muted">ไม่มีรายการ</p>;
