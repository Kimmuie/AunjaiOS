"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { ApprovalCard } from "@/components/commissions/ApprovalCard";
import type { ExpenseCardData } from "@/components/commissions/types";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { FormModal } from "@/components/ui/FormModal";
import { RowActions } from "@/components/ui/RowActions";
import { baht } from "@/components/jobs/types";
import { authed } from "@/lib/session";

type Row = ExpenseCardData["rows"][number];

/** One payment. Only its amount can be changed, and only for this date. */
function ExpenseRow({ row, date, editable, onChanged }: { row: Row; date: string; editable: boolean; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);

  async function save(values: Record<string, string>) {
    await authed(`/commissions/${date}/expenses`,
      { method: "PUT", body: JSON.stringify({ userId: row.userId, name: row.name, amount: Number(values.amount) || 0 }) });
    onChanged();
  }

  return (
    <tr>
      <td className="px-4 py-3 font-bold whitespace-nowrap">{row.userName}</td>
      <td className="px-4 py-3 text-muted">{row.name}</td>
      <td className="px-4 py-3 text-right font-bold">
        {baht(row.amount)}
      </td>
      {editable && (
        <td className="px-4 py-3">
          <RowActions actions={[{ label: "แก้ไข", icon: Pencil, onClick: () => setEditing(true) }]} />
          {editing && (
            <FormModal title={`${row.userName} · ${row.name}`} onClose={() => setEditing(false)} onSubmit={save}
              fields={[{ name: "amount", label: "ยอดฯ สุทธิ (บาท)", type: "number", required: true, defaultValue: row.amount }]} />
          )}
        </td>
      )}
    </tr>
  );
}

/** The monthly payments that fall due on the chosen date. */
export function ExpenseCard({ card, date, onChanged }: { card: ExpenseCardData; date: string; onChanged: () => void }) {
  // One chip per person: their part of this card.
  const people = [...new Set(card.rows.map((r) => r.userId))].map((userId) => {
    const own = card.rows.filter((r) => r.userId === userId);
    const amount = own.reduce((sum, r) => sum + r.amount, 0);
    return { key: userId, name: own[0].userName, amount, pct: card.total ? (amount * 100) / card.total : 0 };
  });

  async function approve() {
    const ok = await confirmAlert({
      title: "อนุมัติค่าใช้จ่ายรายเดือน?",
      description: `จ่าย ${baht(card.total)} และบันทึกลงบัญชี ยกเลิกภายหลังไม่ได้`,
      confirmText: "อนุมัติ",
    });
    if (!ok) return;
    try {
      await authed(`/commissions/${date}/expenses/approve`, { method: "POST", body: JSON.stringify({ expectedTotal: card.total }) });
    } catch (e) {
      toast((e as Error).message);
    }
    onChanged(); // reload after a failure too: the numbers may have changed
  }

  return (
    <ApprovalCard title="ค่าใช้จ่ายรายเดือน" count={card.rows.length} chips={people}
      totalLabel="ยอดฯ สุทธิรวม" total={card.total} approved={card.approved} onApprove={approve}>
      <table className="w-full text-sm">
        <thead className="bg-line text-xs text-muted">
          <tr>
            <th className="px-4 py-2.5 text-left font-semibold whitespace-nowrap">รายชื่อ</th>
            <th className="w-full px-4 py-2.5 text-left font-semibold">ชื่อรายการ</th>
            <th className="px-4 py-2.5 text-right font-semibold whitespace-nowrap">ยอดฯ สุทธิ</th>
            {!card.approved && <th className="w-28 min-w-28 px-4 py-2.5 text-center font-semibold">จัดการ</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {card.rows.map((r) => (
            <ExpenseRow key={`${r.userId}-${r.name}`} row={r} date={date} editable={!card.approved} onChanged={onChanged} />
          ))}
        </tbody>
      </table>
    </ApprovalCard>
  );
}