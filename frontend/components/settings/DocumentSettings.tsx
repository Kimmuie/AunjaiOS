/* eslint-disable @next/next/no-img-element -- uploaded logo preview */
"use client";

import { useEffect, useRef, useState } from "react";
import { banks, cardOf, logoOf, noteColors, type BusinessProfile, type CustomerType, type NoteColor, type NotePreset } from "@/components/documents/shared";
import { Choices } from "@/components/jobs/Choices";
import { toast } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { DataList } from "@/components/ui/DataList";
import { Dropdown } from "@/components/ui/Dropdown";
import { FormModal } from "@/components/ui/FormModal";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { Plus, SquareText, Landmark, CircleUserRound, CreditCard } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";

const PROFILES = "/settings/documents/profiles";
const NOTES = "/settings/documents/notes";

/** One box for everything printed on quotations and receipts: header, bank account and ready-made notes. */
export function DocumentSettings() {
  const [profiles, setProfiles] = useState<BusinessProfile[]>([]);
  const [type, setType] = useState<CustomerType>("Individual");
  // Auto-save: what is on screen, which headers still need saving, and saves running one after another.
  const latest = useRef<BusinessProfile[]>([]);
  const dirty = useRef(new Set<CustomerType>());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef(Promise.resolve());
  const [notes, setNotes] = useState<NotePreset[]>([]);
  const [editing, setEditing] = useState<NotePreset | "new">();

  const fail = (e: Error) => toast(e.message);
  const loadNotes = () => authed<NotePreset[]>(NOTES).then(setNotes, fail);

  useEffect(() => {
    authed<BusinessProfile[]>(PROFILES).then((all) => { latest.current = all; setProfiles(all); }, fail);
    loadNotes();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- load once

  const profile = profiles.find((p) => p.customerType === type);
  function flush() {
    clearTimeout(timer.current);
    for (const changed of dirty.current) {
      const body = latest.current.find((p) => p.customerType === changed)!;
      if (!body.name.trim()) { toast("กรุณากรอกชื่อ จึงจะบันทึกได้"); continue; }
      queue.current = queue.current
        .then(() => authed(PROFILES, { method: "PUT", body: JSON.stringify(body) }))
        .then(() => {}, fail); // quiet when saved; a failed save is shown and does not block the next one
    }
    dirty.current.clear();
  }

  // Saves one second after the last change.
  function set(patch: Partial<BusinessProfile>) {
    latest.current = latest.current.map((p) => (p.customerType === type ? { ...p, ...patch } : p));
    setProfiles(latest.current);
    dirty.current.add(type);
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 1000);
  }

  // Leaving the tab or page saves whatever is still waiting.
  useEffect(() => () => flush(), []); // eslint-disable-line react-hooks/exhaustive-deps -- flush reads only refs

  async function pickImage(key: "logoUrl" | "qrUrl" | "cardUrl" | "stampUrl", file?: File) {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    try {
      set({ [key]: (await authed<{ url: string }>("/avatars", { method: "POST", body })).url }); // the shared image upload
    } catch (e) {
      fail(e as Error);
    }
  }

  const row = editing === "new" ? undefined : editing;
  async function saveNote(v: Record<string, string>) {
    await authed(row ? `${NOTES}/${row.id}` : NOTES, { method: row ? "PUT" : "POST", body: JSON.stringify(v) });
    toast("บันทึกแล้ว");
    await loadNotes();
  }
  async function removeNote() {
    await authed(`${NOTES}/${row!.id}`, { method: "DELETE" });
    toast("ปิดใช้งานแล้ว");
    await loadNotes();
  }

  const field = (key: "name" | "taxId" | "phone" | "lineId" | "accountName" | "accountNumber", label: string, required = false) => (
    <TextField label={label} required={required} value={profile?.[key] ?? ""} onChange={(e) => set({ [key]: e.target.value })} />
  );

  const imageBox = (key: "logoUrl" | "qrUrl" | "cardUrl" | "stampUrl", label: string, src: string | null, shape = "min-h-44 flex-1") => (
    <div className="flex flex-col text-sm font-semibold text-muted">
      {label}
      <label className={`relative mt-1 block cursor-pointer overflow-hidden rounded-lg border border-line bg-page ${shape}`}>
        <img src={src ?? "/empty_image.jpg"} alt={label} className={`absolute inset-0 size-full object-contain ${key === "cardUrl" ? "" : "p-3"}`} />
        <input type="file" accept="image/jpeg,image/png" className="sr-only"
          onChange={(e) => { pickImage(key, e.target.files?.[0]); e.target.value = ""; }} />
        <span className="absolute bottom-2 right-2 flex size-8 items-center justify-center rounded-full border-2 border-page bg-yellow text-navy shadow">
          <Plus size={18} strokeWidth={2.5} />
        </span>
      </label>
    </div>
  );

  return (
    <>
    <Card className="space-y-6">
      <div className="space-y-3">
        <SectionTitle icon={CircleUserRound}>ประเภทลูกค้า</SectionTitle> 
        <Choices className="grid-cols-2" value={type} onChange={(v) => setType(v as CustomerType)}
          options={[{ value: "Individual", label: "บุคคลธรรมดา" }, { value: "Company", label: "บริษัท" }]} />

        {profile && <>
          <SectionTitle icon={SquareText}>รายละเอียดธุรกิจ</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-3">
            {imageBox("logoUrl", "โลโก้", logoOf(profile))}
            <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
              {field("name", type === "Company" ? "ชื่อบริษัท" : "ชื่อร้าน", true)}
              {field("taxId", "Tax ID")}
              {field("phone", "โทร")}
              {field("lineId", "Line")}
              <div className="sm:col-span-2">
                <TextField label="ที่อยู่" maxLength={500} value={profile.address?.replace(/\n/g, " ") ?? ""}
                  onChange={(e) => set({ address: e.target.value })} />
              </div>
            </div>
          </div>

          <SectionTitle icon={Landmark}>บัญชีธนาคาร</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-3">
            {imageBox("qrUrl", "QR รับชำระเงิน", profile.qrUrl)}
            <div className="grid content-start gap-4 sm:col-span-2">
              <div className="text-sm font-semibold text-muted">ธนาคาร
                <Dropdown size="md" className="mt-1" value={profile.bankCode ?? ""} onChange={(bankCode) => set({ bankCode })}
                  options={[{ value: "", label: "ไม่ระบุ" }, ...Object.entries(banks).map(([value, b]) => ({ value, label: b.name }))]} />
              </div>
              {field("accountName", "ชื่อบัญชี")}
              {field("accountNumber", "เลขที่บัญชี")}
            </div>
          </div>

          <SectionTitle icon={CreditCard}>บัตรสะสม</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            {imageBox("cardUrl", "รูปพื้นหลังบัตร (1700 × 925)", cardOf(profile, type), "aspect-[1700/925]")}
            {imageBox("stampUrl", "รูปกล่องสะสมแต้มและรางวัล", profile.stampUrl, "aspect-[1700/925]")}
          </div>
        </>}
      </div>      
    </Card>

      <div className="space-y-3">
        <DataList rows={notes} rowKey={(n) => n.id} searchText={(n) => n.text} onEdit={setEditing}
          add={{ label: "สร้างหมายเหตุ", onClick: () => setEditing("new") }}
          columns={[
            { header: "หมายเหตุ", cell: (n) => <span className="whitespace-normal">{n.text}</span> },
            { header: "สีข้อความ", cell: (n) => <span className={noteColors[n.color].text}>{noteColors[n.color].label}</span> },
          ]} />
      </div>

      {editing && (
        <FormModal title={row ? "แก้ไขหมายเหตุ" : "สร้างหมายเหตุ"} onClose={() => setEditing(undefined)} onSubmit={saveNote}
          onDeactivate={row ? removeNote : undefined}
          fields={[
            { name: "text", label: "หมายเหตุ", required: true, defaultValue: row?.text },
            { name: "color", label: "สีข้อความ", required: true, defaultValue: row?.color ?? "Red",
              options: (Object.keys(noteColors) as NoteColor[]).map((value) => ({ value, label: noteColors[value].label })) },
          ]} />
      )}
    </>
  );
}