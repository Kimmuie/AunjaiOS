"use client";

import { ChevronLeft, ChevronRight, Crown, Pencil, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { StaffModal } from "@/components/teams/StaffModal";
import { TeamModal } from "@/components/teams/TeamModal";
import { gearStatus, memberStatus, roles, toOptions, type Expense, type Gear, type Staff, type Team } from "@/components/teams/types";
import { toast } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataList } from "@/components/ui/DataList";
import { authed } from "@/lib/session";
import { DragScroll } from "@/components/ui/DragScroll";
import { Pill } from "@/components/ui/Pill";

// Order of the list. The owner is not shown.
const roleOrder = ["Awaiting", "Admin", "Technician", "Cancelled"];

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [gear, setGear] = useState<Gear[]>([]);
  const [team, setTeam] = useState<Team | "new">();
  const [person, setPerson] = useState<Staff>();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const scroller = useRef<HTMLDivElement>(null);

  const fail = (e: Error) => toast(e.message);
  const load = () => {
    authed<Team[]>("/teams").then(setTeams, fail);
    authed<{ items: Staff[] }>("/users?pageSize=100").then((r) => setStaff(r.items), fail);
    authed<{ id: string; name: string }[]>("/equipment").then(
      (list) => setGear(list.map((e) => ({ equipmentItemId: e.id, name: e.name, status: "Ready" }))), fail);
    authed<Expense[]>("/monthly-expenses").then(setExpenses, fail);
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const list = staff
    .filter((s) => s.role !== "Owner")
    .sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role) || a.fullName.localeCompare(b.fullName, "th"));

  const slide = (direction: number) => scroller.current?.scrollBy({ left: direction * 360, behavior: "smooth" });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">รายชื่อทีมช่าง</h2>
        <Button onClick={() => setTeam("new")} className="flex items-center gap-1"><Plus size={16} />สร้างทีมช่าง</Button>
      </div>

      <DragScroll className="gap-4 pb-2">
        {teams.length === 0 && <p className="text-muted">ยังไม่มีทีม</p>}
        {teams.map((t) => (
          <Card key={t.id} className="flex w-full shrink-0 flex-col gap-3 text-sm md:w-96">
            <div className="flex items-start justify-between">
              <h2 className="text-xl font-bold">{t.teamName}</h2>
              <Button variant="secondary" aria-label="แก้ไข" className="p-2!" onClick={() => setTeam(t)}><Pencil size={14} /></Button>
            </div>
            <p><b>รถที่ใช้:</b> {t.vehicleUsed || "-"}</p>
            <p><b>รายชื่อช่าง:</b></p>
            <ul className="flex-1 space-y-1 rounded-lg border border-line p-3">
              {t.members.length === 0 && <li className="text-muted w-full h-full flex justify-center items-center">ยังไม่มีสมาชิก</li>}
              {t.members.map((m) => (
                <li key={m.id} className="flex items-center gap-2">
                  <span className="flex-1 flex-row flex gap-2 items-center">{staff.find((s) => s.id === m.userId)?.nickname || m.fullName}
                    {m.memberRole === "Lead" && <Crown size={14} className="text-yellow" />}
                  </span>
                  
                  <b>{m.phone}</b><Pill {...memberStatus[m.status]} />
                </li>
              ))}
            </ul>
            <p><b>รายการอุปกรณ์:</b></p>
            <ul className="space-y-1 rounded-lg border border-line p-3">
              {t.equipment.map((g) => (
                <li key={g.equipmentItemId} className="flex justify-between gap-2">{g.name}<Pill {...gearStatus[g.status]} /></li>
              ))}
            </ul>
          </Card>
        ))}
      </DragScroll>

      <h2 className="text-xl font-bold">รายชื่อพนักงาน</h2>
      <DataList rows={list} rowKey={(s) => s.id} pageSize={6} onEdit={setPerson}
        searchText={(s) => `${s.nickname ?? ""} ${s.fullName} ${s.phone} ${s.email}`}
        filter={{ label: "สถานะ", options: toOptions(roles).filter((o) => o.value !== "Owner"), match: (s, v) => s.role === v }}
        columns={[
          { header: "รูปปก", cell: (s) => <div className="size-20 overflow-hidden rounded-lg bg-soft"><Avatar key={s.avatarUrl} src={s.avatarUrl} /></div> },
          { header: "ข้อมูลส่วนตัว", cell: (s) => (
            <div className="text-left font-normal text-muted"><b className="text-primary">{s.nickname}</b><p>{s.fullName}</p><p>{s.phone}</p><p>{s.email}</p></div>) },
          { header: "ค่าใช้จ่ายรายเดือน", cell: (s) => (
            <ul className="list-inside list-disc text-left font-normal text-muted">
              {expenses.filter((e) => e.userId === s.id).map((e, i) => (
                <li key={i}>{e.name} ({e.payDay ? `ทุกวันที่ ${e.payDay}` : "ทุกวันสุดท้ายของเดือน"}) ({e.amount.toLocaleString()} บาท)</li>
              ))}
            </ul>) },
          { header: "สถานะ", cell: (s) => <Pill className="min-w-8" {...(roles[s.role] ?? roles.Awaiting)} /> },
        ]} />

      {team && (
        <TeamModal team={team === "new" ? undefined : team} staff={staff} gear={gear}
          onClose={() => setTeam(undefined)} onSaved={load} />
      )}
      {person && (
        <StaffModal person={person} expenses={expenses.filter((e) => e.userId === person.id)}
          onClose={() => setPerson(undefined)} onSaved={load} />
      )}
    </div>
  );
}