"use client";

import { Check, Plus, Trash, CircleExclamationPoint } from "lucide-react";
import { useState } from "react";
import { Choices } from "@/components/jobs/Choices";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { noteColors, type Note, type NoteColor, type NotePreset } from "./shared";

/** `key` and `custom` exist only on screen: custom = typed by hand, otherwise picked from the presets. */
export type NoteRow = Note & { key: string; custom: boolean };

export const newKey = () => Math.random().toString(36).slice(2);

export function NoteEditor({ rows, presets, onChange }: { rows: NoteRow[]; presets: NotePreset[]; onChange: (rows: NoteRow[]) => void }) {
  const [mode, setMode] = useState("preset");

  // Red notes are listed first, so a new row starts on a red one.
  const ordered = [...presets].sort((a, b) => Number(b.color === "Red") - Number(a.color === "Red"));

  function add() {
    if (mode === "custom") return onChange([...rows, { key: newKey(), custom: true, text: "", color: "Red" }]);
    const first = ordered[0];
    if (!first) return toast("ยังไม่มีตัวเลือก กรุณาเพิ่มในหน้าตั้งค่า แท็บเอกสาร");
    onChange([...rows, { key: newKey(), custom: false, text: first.text, color: first.color }]);
  }
  const update = (key: string, patch: Partial<NoteRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle icon={CircleExclamationPoint}>แก้ไขหมายเหตุ</SectionTitle>
        <Button onClick={add} className="flex items-center gap-2"><Plus size={16} />เพิ่มรายการ</Button>
      </div>
      <Choices className="grid-cols-2" options={[{ value: "preset", label: "ตัวเลือก" }, { value: "custom", label: "กำหนดเอง" }]} value={mode} onChange={setMode} />

      {rows.map((row) => (
        <div key={row.key} className="space-y-3 border border-line bg-white p-3 rounded-md">
          <div className="flex items-center justify-between">
            <div className="flex gap-3">
              {(Object.keys(noteColors) as NoteColor[]).map((color) => (
                <button key={color} type="button" onClick={() => update(row.key, { color })} aria-label={noteColors[color].label}
                  aria-pressed={row.color === color} title={noteColors[color].label}
                  className={`flex size-6 cursor-pointer items-center justify-center rounded-full text-white ${noteColors[color].dot}`}>
                  {row.color === color && <Check size={14} />}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => onChange(rows.filter((r) => r.key !== row.key))} aria-label="ลบหมายเหตุ" className="cursor-pointer p-1 text-muted  hover:text-red-text">
              <Trash size={18} />
            </button>
          </div>
          {row.custom ? (
            <input value={row.text} onChange={(e) => update(row.key, { text: e.target.value })} maxLength={200} placeholder="พิมพ์หมายเหตุ"
              aria-label="หมายเหตุ" className="w-full rounded-lg border border-line bg-page px-3 py-2.5 text-sm outline-none" />
          ) : (
            <Dropdown value={row.text} options={ordered.map((p) => ({ value: p.text, label: p.text }))}
              onChange={(text) => update(row.key, { text, color: presets.find((p) => p.text === text)!.color })} />
          )}
        </div>
      ))}
    </div>
  );
}