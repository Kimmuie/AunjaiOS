"use client";

import { useState } from "react";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { RowList } from "@/components/ui/RowList";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { roles, toOptions, type Expense, type Staff } from "./types";
import { CircleDollarSign } from "lucide-react";

type Row = { key: string; name: string; payDay: string; amount: string };
type Props = { person: Staff; expenses: Expense[]; onClose: () => void; onSaved: () => void };

const days = [
  ...Array.from({ length: 28 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
  { value: "0", label: "วันสุดท้ายของเดือน" },
];

export function StaffModal({ person, expenses, onClose, onSaved }: Props) {
  const [role, setRole] = useState(person.role);
  const [rows, setRows] = useState<Row[]>(() => expenses.map((e) =>
    ({ key: String(Math.random()), name: e.name, payDay: String(e.payDay), amount: String(e.amount) })));
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (role !== person.role)
        await authed(`/users/${person.id}/role`, { method: "PUT", body: JSON.stringify({ role }) });
      await authed(`/monthly-expenses/${person.id}`, {
        method: "PUT",
        body: JSON.stringify(rows.map((r) => ({ name: r.name, payDay: Number(r.payDay), amount: Number(r.amount) }))),
      });
      toast("บันทึกแล้ว");
      onSaved();
      onClose();
    } catch (err) {
      toast((err as Error).message);
      onSaved(); // the status may already be saved
      setBusy(false);
    }
  }

  return (
    <Modal title="แก้ไขรายชื่อ" showClose onClose={onClose}>
      <form onSubmit={save}>
        <div className="max-h-[65dvh] space-y-4 overflow-y-auto p-6">
          <dl className="space-y-3 rounded-lg border border-line p-4">
            {[["ชื่อเล่น", person.nickname], ["ชื่อ-นามสกุล", person.fullName], ["เบอร์", person.phone], ["อีเมล", person.email]].map(
              ([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-muted/50">{label}</dt>
                  <dd className="font-bold text-muted">{value || "-"}</dd>
                </div>
              ))}
          </dl>
          <div className="text-sm font-semibold text-muted">
            สถานะ <span className="text-red-text">*</span>
            <Dropdown size="md" className="mt-1" value={role} onChange={setRole}
              options={toOptions(roles).filter((o) => o.value !== "Owner")} />
          </div>
          <RowList icon={CircleDollarSign} title="ค่าใช้จ่ายรายเดือน" rows={rows} onChange={setRows}
            create={() => ({ key: String(Math.random()), name: "", payDay: "15", amount: "" })}>
            {(row, update) => (
              <div className="grid gap-3 sm:grid-cols-3">
                <TextField label="ชื่อรายการ" required maxLength={200} value={row.name} onChange={(e) => update({ name: e.target.value })} />
                <div className="text-sm font-semibold text-muted">
                  วันที่ต้องจ่าย
                  <Dropdown size="md" className="mt-1" options={days} value={row.payDay} onChange={(payDay) => update({ payDay })} />
                </div>
                <TextField label="จำนวน" type="number" min={1} step="any" required value={row.amount} onChange={(e) => update({ amount: e.target.value })} />
              </div>
            )}
          </RowList>
        </div>
        <footer className="flex justify-end border-t border-line px-6 py-4">
          {/* <Button variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}