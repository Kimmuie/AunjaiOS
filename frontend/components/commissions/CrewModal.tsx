"use client";

import { CircleUserRound, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Picker } from "@/components/ui/Picker";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { TextField } from "@/components/ui/TextField";
import type { Crew } from "@/components/commissions/types";

type Props = {
  title: string;
  crew: Crew;
  amount: number;
  technicians: { value: string; label: string }[];
  onClose: () => void;
  onSave: (amount: number | null, userIds: string[]) => Promise<void>; // amount null = not changed
};

/** Edits the amount and the technicians of one commission row. */
export function CrewModal({ title, crew, amount, technicians, onClose, onSave }: Props) {
  const [text, setText] = useState(String(amount));
  const [ids, setIds] = useState(crew.map((c) => c.userId));
  const [busy, setBusy] = useState(false);

  const nameOf = (id: string) => technicians.find((t) => t.value === id)?.label ?? crew.find((c) => c.userId === id)?.name;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const next = Number(text) || 0;
      await onSave(next === amount ? null : next, ids);
      onClose();
    } catch (error) {
      toast((error as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={title} showClose onClose={onClose}>
      <form onSubmit={submit} className="text-left">
        <div className="max-h-[65dvh] space-y-4 overflow-y-auto p-6">
          <TextField label="ยอดคอมฯ (บาท)" type="number" min={0} step="0.01" value={text}
            onChange={(e) => setText(e.target.value)} />

          <div className="flex items-center justify-between gap-3">
            <SectionTitle icon={CircleUserRound}>รายชื่อช่าง</SectionTitle>
            <Picker multiple placeholder="ค้นหาชื่อช่าง" emptyText="ไม่พบช่าง" trigger={<><Plus size={16} />เพิ่มช่าง</>}
              options={technicians} selected={ids} onChange={setIds} />
          </div>
          <ul className="space-y-6 rounded-lg border border-line p-3 text-sm">
            {ids.length === 0 && <li className="text-muted">ยังไม่มีช่าง</li>}
            {ids.map((id) => (
              <li key={id} className="flex items-center justify-between gap-2">
                {nameOf(id)}
                <button type="button" aria-label="นำออก" className="cursor-pointer"
                  onClick={() => setIds((list) => list.filter((x) => x !== id))}><X size={16} /></button>
              </li>
            ))}
          </ul>
        </div>
        <footer className="flex justify-end border-t border-line px-6 py-4">
          {/* <Button variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}
