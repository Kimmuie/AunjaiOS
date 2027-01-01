"use client";

import { Calendar, NotepadText, Receipt, CircleUserRound } from "lucide-react";
import { coordinates, MapCard, typeLabel, type Customer } from "@/components/customers/shared";
import { Modal } from "@/components/ui/Modal";
import { Pill } from "@/components/ui/Pill";
import { RowList } from "@/components/ui/RowList";
import { EditedBadge } from "./EditedBadge";
import { JobTotals } from "./JobTotals";
import { acTypes, costTitles, itemTypes, states, type JobChange, type JobDetail } from "./types";
import { SectionTitle } from "@/components/ui/SectionTitle";

const typedPrice = ["Repair", "BuyInstall", "BuyBack"]; // types whose price was typed by hand, so it is shown per row

/** Read-only view of one job. */
export function ViewJobModal({ job, customer, onClose }: { job: JobDetail; customer?: Customer; onClose: () => void }) {
  const changes = job.changes ?? [];
  const url = job.googleMapsUrl ?? "";
  const point = job.lat !== null && job.lng !== null ? { lat: job.lat, lng: job.lng } : null;
  const pin = point ?? coordinates(url);
  const at = pin && `${pin.lat}, ${pin.lng}`;
  const [year, month, date] = job.scheduledDate.split("-");

  return (
    <Modal title="ดูรายละเอียดใบงานบริการ" subtitle={`#${job.jobNumber ?? "Draft"}`} showClose onClose={onClose}>
      <div className="max-h-[75dvh] space-y-5 overflow-y-auto p-4 sm:p-6">
        <Section icon={CircleUserRound} title="ข้อมูลลูกค้า">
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

        <Section icon={NotepadText} title="รายละเอียดงานบริการ">
          {job.items.length === 0 && <Empty />}
          <RowList mode="view" rows={job.items.map((i) => ({ ...i, key: i.id }))}
            rowTitle={(i) => itemTypes[i.itemType]} note={(i) => i.note}
            badge={(i) => <EditedBadge changes={changes.filter((c) => c.id === i.id)} />}
            fields={(i) => [
              ["ประเภท", i.acType && acTypes[i.acType]],
              ["ขนาด", i.btu && `${i.btu.toLocaleString()} BTU`],
              ["ยี่ห้อ", i.brand],
              ["รุ่น", i.model],
              ["จำนวน", `${i.qty} เครื่อง`],
              ["ราคา", typedPrice.includes(i.itemType) && i.unitPrice.toLocaleString()],
            ]} />
          <Removed changes={changes.filter((c) => c.kind === "Removed" && c.item)} />
        </Section>

        <Section icon={NotepadText} title="รายละเอียดค่าใช้จ่าย">
          {job.adjustments.length === 0 && <Empty />}
          <RowList mode="view" rows={job.adjustments.map((a) => ({ ...a, key: a.id }))}
            rowTitle={(a) => costTitles[a.adjType]} note={(a) => a.note}
            badge={(a) => <EditedBadge changes={changes.filter((c) => c.id === a.id)} />}
            fields={(a) => [
              ["รายละเอียด", a.adjType !== "Deposit" && a.description],
              [a.adjType === "ExtraCharge" ? "ราคาต่อหน่วย" : "ราคา", a.unitPrice.toLocaleString()],
              ["จำนวน", a.adjType === "ExtraCharge" && String(a.qty)],
            ]} />
          <Removed changes={changes.filter((c) => c.kind === "Removed" && c.cost)} />
        </Section>

        <Section icon={Calendar} title="กำหนดการนัดหมาย">
          <div className="grid gap-4 sm:grid-cols-2">
            <Info label="วันที่นัดหมาย">{`${month} / ${date} / ${year}`}</Info>
            <Info label="ช่วงเวลาเข้าบริการ">{job.timeSlot ?? "-"}</Info>
            <Info label="ทีมช่างผู้รับผิดชอบ">{job.teamName ?? "-"}</Info>
            <Info label="สถานะงาน"><Pill {...states[job.draftStatus === "Draft" ? "Draft" : job.status]} className="inline-flex" /></Info>
          </div>
        </Section>

        <Section icon={Receipt} title="สรุปประมาณการค่าบริการ">
          <JobTotals job={job} />
        </Section>
      </div>
    </Modal>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof CircleUserRound; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-line p-4 shadow-sm">
      <SectionTitle icon={Icon}>{title}</SectionTitle>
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

/** Rows the team leader removed are gone from the list, so they get their own line. */
function Removed({ changes }: { changes: JobChange[] }) {
  if (changes.length === 0) return null;
  return <p className="flex items-center gap-2 text-sm text-muted">มีรายการที่ถูกลบ <EditedBadge changes={changes} /></p>;
}

const Empty = () => <p className="text-center text-sm text-muted">ไม่มีรายการ</p>;