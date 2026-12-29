"use client";

import { Crown, Plus, X, SquareText, CircleUserRound, NotepadText } from "lucide-react";
import { useState } from "react";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { Picker } from "@/components/ui/Picker";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { gearStatus, memberStatus, toOptions, type Gear, type Member, type Staff, type Team } from "./types";

type Props = { team?: Team; staff: Staff[]; gear: Gear[]; onClose: () => void; onSaved: () => void };
const send = <T,>(path: string, method: string, body?: unknown) =>
  authed<T>(`/teams${path}`, { method, body: body ? JSON.stringify(body) : undefined });

export function TeamModal({ team, staff, gear, onClose, onSaved }: Props) {
  const [name, setName] = useState(team?.teamName ?? "");
  const [vehicle, setVehicle] = useState(team?.vehicleUsed ?? "");
  const [members, setMembers] = useState<Member[]>(team?.members ?? []);
  const [items, setItems] = useState<Gear[]>(team?.equipment ?? gear);
  const [busy, setBusy] = useState(false);

  const change = (userId: string, patch: Partial<Member>) =>
    setMembers((list) => list.map((m) => (m.userId === userId ? { ...m, ...patch } : m)));

  function selectStaff(ids: string[]) {
    const next: Member[] = ids.map((id) => {
      const existing = members.find((m) => m.userId === id);
      if (existing) return existing;
      const user = staff.find((u) => u.id === id)!;
      return { id: "", userId: id, fullName: user.nickname || user.fullName, phone: user.phone, memberRole: "Tech", status: "Available" };
    });
    if (next.length && !next.some((m) => m.memberRole === "Lead")) next[0] = { ...next[0], memberRole: "Lead" };
    setMembers(next);
  }

  async function run(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
      onSaved();
      onClose();
    } catch (e) {
      toast((e as Error).message);
      onSaved(); // some steps may already be saved: show the real state
      setBusy(false);
    }
  }

  const save = () => run(async () => {
    const body = { teamName: name, vehicleUsed: vehicle };
    const saved = await send<Team>(team ? `/${team.id}` : "", team ? "PUT" : "POST", body);
    const path = `/${saved.id}`;
    const old = team?.members ?? [];
    for (const m of old)
      if (!members.some((x) => x.userId === m.userId)) await send(`${path}/members/${m.id}`, "DELETE");
    for (const m of members)
      if (!old.some((x) => x.userId === m.userId))
        await send(`${path}/members`, "POST", { userId: m.userId, memberRole: "Tech" });
    const fresh = await send<Team>(path, "GET");
    // Demote before promoting, so there are never two leaders.
    for (const m of [...members].sort((a) => (a.memberRole === "Lead" ? 1 : -1))) {
      const id = fresh.members.find((x) => x.userId === m.userId)!.id;
      await send(`${path}/members/${id}`, "PUT", { memberRole: m.memberRole, status: m.status });
    }
    for (const g of items) await send(`${path}/equipment/${g.equipmentItemId}`, "PUT", { status: g.status });
    toast("บันทึกแล้ว");
  });

  async function remove() {
    if (await confirmAlert({ title: "ปิดใช้งานทีม?", description: `คุณแน่ใจหรือไม่ที่จะปิดใช้งานทีม ${team!.teamName}`, confirmText: "ยืนยัน" }))
      await run(() => send(`/${team!.id}`, "DELETE"));
  }

  return (
    <Modal title={team ? "จัดการทีม" : "สร้างทีมใหม่"} showClose onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="max-h-[65dvh] space-y-4 overflow-y-auto p-6">
          <SectionTitle icon={SquareText}>รายละเอียดทีม</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="ชื่อทีม" required value={name} onChange={(e) => setName(e.target.value)} />
            <TextField label="รถที่ใช้" value={vehicle} onChange={(e) => setVehicle(e.target.value)} />
          </div>

          <div className="flex items-center justify-between">
            <SectionTitle icon={CircleUserRound}>รายชื่อช่าง</SectionTitle>
            <Picker multiple placeholder="ค้นหาชื่อช่าง" emptyText="ไม่พบช่าง"
              trigger={<><Plus size={16} />จัดการช่าง</>}
              options={staff.filter((u) => u.role === "Technician").map((u) => ({ value: u.id, label: u.nickname || u.fullName }))}
              selected={members.map((m) => m.userId)} onChange={selectStaff} />
          </div>
          <ul className="space-y-2 rounded-lg border border-line p-3 text-sm">
            {members.length === 0 && <li className="text-muted">ยังไม่มีช่าง</li>}
            {members.map((m) => (
              <li key={m.userId} className="flex flex-wrap items-center gap-2">
                <button type="button" aria-label="ตั้งเป็นหัวหน้าทีม" className="cursor-pointer"
                  onClick={() => setMembers((l) => l.map((x) => ({ ...x, memberRole: x.userId === m.userId ? "Lead" : "Tech" })))}>
                  <Crown size={18} className={m.memberRole === "Lead" ? "text-yellow" : "text-line"} />
                </button>
                <span className="flex-1">{staff.find((s) => s.id === m.userId)?.nickname || m.fullName}</span>
                <b>{m.phone}</b>
                <Dropdown className="w-32" options={toOptions(memberStatus)} value={m.status}
                  onChange={(v) => change(m.userId, { status: v as Member["status"] })} />
                <button type="button" aria-label="นำออก" className="cursor-pointer pl-5"
                  onClick={() => setMembers((l) => l.filter((x) => x.userId !== m.userId))}><X size={16} /></button>
              </li>
            ))}
          </ul>

          <SectionTitle icon={NotepadText}>รายการอุปกรณ์</SectionTitle>
          <ul className="space-y-2 rounded-lg border border-line p-3 text-sm">
            {items.map((g) => (
              <li key={g.equipmentItemId} className="flex items-center justify-between gap-2">
                {g.name}
                <Dropdown className="w-32" options={toOptions(gearStatus)} value={g.status}
                  onChange={(v) => setItems((l) => l.map((x) => (x === g ? { ...g, status: v as Gear["status"] } : x)))} />
              </li>
            ))}
          </ul>
        </div>
        <footer className="flex justify-between border-t border-line px-6 py-4">
          <div className="flex gap-2">
            {/* <Button variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
            {team && <Button variant="danger" disabled={busy} onClick={remove}>ปิดใช้งาน</Button>}
          </div>
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}