"use client";

import { Lock, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { gearStatus, type Gear } from "@/components/teams/types";
import type { MyTeam } from "@/components/technician/types";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { authed } from "@/lib/session";

const urgency: Record<Gear["status"], number> = { Out: 0, Low: 1, Ready: 2, None: 3 };
const statuses = ["Ready", "Low", "Out"] as const;

const updatedText = (at: string | null) =>
  at ? `อัปเดตล่าสุด ${new Date(at).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} น.` : "ยังไม่เคยตรวจนับ";

/** Stock of one team. The leader edits it in place, one tap per item. */
export function StockCard({ team, onSaved, onEditing }: { team: MyTeam; onSaved: () => void; onEditing: (editing: boolean) => void }) {
  const [draft, setDraft] = useState<Gear[] | null>(null); // null = not editing
  const [busy, setBusy] = useState(false);
  const editing = draft !== null;
  useEffect(() => onEditing(editing), [editing, onEditing]); // the page hides everything else

  // What is missing comes first. While editing, rows stay where they are.
  const items = draft ?? [...team.equipment].sort((a, b) => urgency[a.status] - urgency[b.status]);
  const count = (status: Gear["status"]) => team.equipment.filter((g) => g.status === status).length;

  async function save() {
    setBusy(true);
    try {
      await authed(`/my-team/${team.id}/stock`, {
        method: "PUT",
        body: JSON.stringify({ items: draft!.map((g) => ({ equipmentItemId: g.equipmentItemId, status: g.status })) }),
      });
      toast("บันทึกสต็อกแล้ว");
      setDraft(null);
      onSaved();
    } catch (e) {
      toast((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <Card className="rounded-2xl p-0">
      <div className="flex items-start justify-between gap-3 border-b border-line p-5">
        <div className="min-w-0">
          <h2 className="font-bold">สต็อกและอุปกรณ์</h2>
          <p className="text-xs text-muted">{updatedText(team.stockUpdatedAt)}</p>
          <div className="mt-2 flex gap-2 empty:hidden">
            {(["Out", "Low"] as const).filter((s) => count(s) > 0).map((s) => (
              <Pill key={s} label={`${gearStatus[s].label} ${count(s)}`} color={gearStatus[s].color} className="min-w-14" />
            ))}
          </div>
        </div>
        {team.isLead && !draft && (
          <Button variant="secondary" className="flex shrink-0 items-center gap-1.5 px-3 py-2" disabled={team.equipment.length === 0}
            onClick={() => setDraft(team.equipment)}>
            <Pencil size={14} />แก้ไข
          </Button>
        )}
      </div>

      <ul className="px-5">
        {items.length === 0 && <li className="py-6 text-center text-sm text-muted">ยังไม่มีรายการอุปกรณ์</li>}
        {items.map((g) => draft ? (
          <li key={g.equipmentItemId} className="py-3">
            <p className="mb-2 font-semibold">{g.name}</p>
            <div className="grid grid-cols-3 gap-1.5">
              {statuses.map((s) => (
                <button key={s} type="button" aria-pressed={g.status === s}
                  onClick={() => setDraft(draft.map((x) => (x.equipmentItemId === g.equipmentItemId ? { ...x, status: x.status === s ? "None" : s } : x)))}
                  className={`min-h-10 cursor-pointer rounded-lg border text-sm font-semibold ${g.status === s ? gearStatus[s].color : "border-line bg-white text-muted"}`}>
                  {gearStatus[s].label}
                </button>
              ))}
            </div>
          </li>
        ) : (
          <li key={g.equipmentItemId} className="flex items-center justify-between gap-3 py-3">
            <span className="font-semibold">{g.name}</span>
            {g.status === "None"
              ? <span aria-label={gearStatus.None.label} className="min-w-20 text-center text-muted">-</span>
              : <Pill label={gearStatus[g.status].label} color={gearStatus[g.status].color} />}
          </li>
        ))}
      </ul>

      {!team.isLead && (
        <p className="flex items-center justify-center gap-2 border-t border-line p-4 text-sm text-muted"><Lock size={14} />เฉพาะหัวหน้าทีมแก้ไขสต็อกได้</p>
      )}
      {/* While editing, the buttons stay in reach at the bottom of the screen. */}
      {draft && (
        <div className="sticky bottom-0 grid grid-cols-2 gap-3 rounded-b-2xl border-t border-line bg-white p-4">
          <Button variant="secondary" disabled={busy} onClick={() => setDraft(null)}>ยกเลิก</Button>
          <Button disabled={busy} onClick={save}>บันทึก</Button>
        </div>
      )}
    </Card>
  );
}