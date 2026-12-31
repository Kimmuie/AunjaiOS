"use client";

import { ChevronDown, Crown, Truck } from "lucide-react";
import { useState } from "react";
import { memberStatus } from "@/components/teams/types";
import { CallButton } from "@/components/technician/CallButton";
import type { MyTeam } from "@/components/technician/types";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";

/** The team and its vehicle. Opens to show who to call. */
export function TeamCard({ team }: { team: MyTeam }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="flex w-full cursor-pointer items-center gap-3 bg-navy p-5 text-left text-white">
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-bold">{team.teamName}</span>
          <span className="mt-1 flex items-center gap-2 text-sm text-white/70">
            <Truck size={16} className="shrink-0" />{team.vehicleUsed || "ยังไม่ได้กำหนดรถ"}
          </span>
        </span>
        <ChevronDown size={22} className={cn("shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="divide-y divide-line">
          {team.members.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-5 py-3">
              <span className="size-12 shrink-0 overflow-hidden rounded-full bg-soft"><Avatar src={m.avatarUrl} /></span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-semibold">
                  <span className="truncate">{m.name}</span>
                  {m.memberRole === "Lead" && <Crown size={15} aria-label="หัวหน้าทีม" className="shrink-0 text-yellow" />}
                  {m.isMe && <span className="shrink-0 rounded-full bg-soft px-2 text-xs">คุณ</span>}
                </p>
                <p className="text-sm text-muted">
                  {/* {m.memberRole === "Lead" ? "หัวหน้าทีม" : "ช่าง"} ·  */}
                  {m.phone}
                </p>
                {m.status === "Absent" && <p className="text-xs font-semibold text-red-text">{memberStatus.Absent.label}วันนี้</p>}
              </div>
              {!m.isMe && m.phone && <CallButton phone={m.phone} name={m.name} />}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}