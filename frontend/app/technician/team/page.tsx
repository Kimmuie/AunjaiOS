"use client";

import { ChevronRight, ClipboardCheck, Crown } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { StockCard } from "@/components/technician/StockCard";
import { TeamCard } from "@/components/technician/TeamCard";
import type { MyTeams } from "@/components/technician/types";
import { toast } from "@/components/ui/Alert";
import { authed } from "@/lib/session";

const PICKED = "aunjai.myTeam";

export default function TechnicianTeamPage() {
  const [data, setData] = useState<MyTeams>();
  const [picked, setPicked] = useState("");
  const [version, setVersion] = useState(0); // bump to reload
  const [editing, setEditing] = useState(false); // editing stock

  useEffect(() => {
    authed<MyTeams>("/my-team").then((d) => {
      setData(d);
      try { setPicked((p) => p || (localStorage.getItem(PICKED) ?? "")); } catch { /* starts on the first team */ }
    }, (e: Error) => toast(e.message));
  }, [version]);

  if (!data) return <p className="flex min-h-[60dvh] items-center justify-center text-sm text-muted">กำลังโหลด…</p>;

  const team = data.teams.find((t) => t.id === picked) ?? data.teams[0];
  const pick = (id: string) => {
    setPicked(id);
    try { localStorage.setItem(PICKED, id); } catch { /* only a convenience */ }
  };

  // The wrapper fills the screen (minus phone header and page padding) so the footer sits at the bottom.
  return (
    <div className="mx-auto flex w-full min-h-[calc(100dvh-6.25rem)] max-w-5xl flex-col gap-4 md:min-h-[calc(100dvh-3rem)]">
      {data.teams.length > 1 && (
        <nav aria-label="เลือกทีม" className="flex gap-2 overflow-x-auto pb-1">
          {data.teams.map((t) => (
            <button key={t.id} type="button" onClick={() => pick(t.id)} aria-pressed={t.id === team.id}
              className={`flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold ${t.id === team.id ? "border-navy bg-navy text-white" : "border-line bg-white"}`}>
              {t.teamName}
              {t.isLead && <Crown size={14} aria-label="คุณเป็นหัวหน้าทีม" className="text-yellow" />}
            </button>
          ))}
        </nav>
      )}

      {/* Phone: team, stock, then the links. Desktop: the stock moves to its own column. */}
      <div className="grid w-full items-start gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr]">
        <div className={editing ? "hidden" : ""}>
          {team ? <TeamCard team={team} />
            : <p className="rounded-2xl border border-line bg-white p-8 text-center text-muted">คุณยังไม่ได้อยู่ในทีมช่าง กรุณาติดต่อเจ้าของร้าน</p>}
        </div>

        {team && (
          <div className={editing ? "lg:col-span-2" : "lg:col-start-2 lg:row-span-2 lg:row-start-1"}>
            {/* key: switching teams drops a half-finished edit */}
            <StockCard key={team.id} team={team} onSaved={() => setVersion((v) => v + 1)} onEditing={setEditing} />
          </div>
        )}

        {/* <div className={editing ? "hidden" : "space-y-4"}>
          <Link href="/technician/team/sop" className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 hover:bg-soft">
            <ClipboardCheck size={22} className="mx-2"/>
            <span className="flex-1">
              <span className="block font-bold">มาตรฐานงานบริการ 11 ขั้นตอน (SOP)</span>
              <span className="block text-xs text-muted">คู่มือปฏิบัติงานช่าง อุ่นใจแอร์</span>
            </span>
            <ChevronRight size={20} className="shrink-0 text-muted" />
          </Link>
        </div> */}
      </div>

      {data.ownerPhone && !editing && <p className="mt-auto pt-4 text-center text-xs text-muted">เบอร์ติดต่อเจ้าของร้าน {data.ownerPhone}</p>}
    </div>
  );
}