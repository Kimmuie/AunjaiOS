"use client";

import { useState } from "react";
import { autoItems, pillOf, type Category, type FinanceRow, type Item } from "@/components/finance/types";
import { today } from "@/components/jobs/types";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { Pill } from "@/components/ui/Pill";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";

type Props = {
  row?: FinanceRow; // empty = create
  categories: Category[];
  items: Item[];
  onClose: () => void;
  onSaved: () => void;
};

export function FinanceModal({ row, categories, items, onClose, onSaved }: Props) {
  const [itemId, setItemId] = useState(row?.itemId ?? "");
  const [note, setNote] = useState(row?.note ?? "");
  const [amount, setAmount] = useState(row ? String(row.amount) : "");
  const [date, setDate] = useState(row?.date ?? today);
  const [busy, setBusy] = useState(false);
  // Every item of every หมวดหมู่, grouped in the same order as the categories.
  const choices = categories.flatMap((category) => items
    .filter((item) => item.categoryId === category.id && !autoItems.includes(item.name))
    .map((item) => ({ item, category })));

  async function send(path: string, options: RequestInit, done: string) {
    setBusy(true);
    try {
      await authed(path, options);
      toast(done);
      onSaved();
      onClose();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount.replaceAll(",", ""));
    const categoryId = items.find((i) => i.id === itemId)?.categoryId; // the item decides the หมวดหมู่
    if (!categoryId || !itemId || !date) return toast("กรุณากรอกข้อมูลให้ครบ");
    if (!Number.isFinite(value) || value === 0) return toast("กรุณากรอกยอดเงินเป็นตัวเลข");
    send(row ? `/finance/${row.id}` : "/finance", {
      method: row ? "PUT" : "POST",
      body: JSON.stringify({ categoryId, itemId, note, amount: value, date }),
    }, "บันทึกแล้ว");
  }

  async function remove() {
    const ok = await confirmAlert({ title: "ลบรายการนี้?", description: "รายการจะไม่ถูกนำไปคิดยอดอีก", confirmText: "ปิดใช้งาน" });
    if (ok) send(`/finance/${row!.id}`, { method: "DELETE" }, "ลบแล้ว");
  }

  return (
    <Modal title={row ? "แก้ไขค่าใช้จ่าย" : "สร้างค่าใช้จ่าย"} showClose onClose={onClose}>
      <form onSubmit={save} noValidate>
        <div className="space-y-4 p-6">
          <div className="text-sm font-semibold text-muted">
            รายการ <span className="text-red-text">*</span>
            <Dropdown size="md" className="mt-1" value={itemId} onChange={setItemId}
              options={choices.map(({ item, category }) => ({ value: item.id, label: item.name,
                extra: <Pill label={category.name} color={pillOf(category.color)} /> }))} />
            {items.length > 0 && choices.length === 0 && (
              <p className="mt-1 text-xs font-normal">ยังไม่มีรายการ เพิ่มได้ที่การตั้งค่า แท็บบัญชี</p>
            )}
          </div>
          <TextField label="หมายเหตุ" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          <div>
            <TextField label="ยอดเงิน" required value={amount} onChange={(e) => setAmount(e.target.value)} />
            <p className="mt-1 text-xs text-muted">ใส่เครื่องหมายลบสำหรับรายจ่าย เช่น -1000 ส่วนรายรับใส่ตัวเลขปกติ</p>
          </div>
          <TextField label="วันที่" required type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <footer className="flex justify-between border-t border-line px-6 py-4">
          <div className="flex gap-2">
            {/* <Button type="button" variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
            {row && <Button type="button" variant="danger" disabled={busy} onClick={remove}>ปิดใช้งาน</Button>}
          </div>
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}