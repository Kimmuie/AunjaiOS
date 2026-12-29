"use client";

import Link from "next/link";
import { ApprovalCard } from "@/components/commissions/ApprovalCard";
import { CrewRow } from "@/components/commissions/CrewRow";
import type { TeamCardData } from "@/components/commissions/types";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { baht, describe } from "@/components/jobs/types";
import { authed } from "@/lib/session";

type Props = { card: TeamCardData; date: string; technicians: { value: string; label: string }[]; onChanged: () => void };

/** One team's commission for the chosen date. */
export function TeamCard({ card, date, technicians, onChanged }: Props) {
  const total = card.jobsTotal + card.extra.amount;
  const editable = !card.approved;

  async function approve() {
    const ok = await confirmAlert({
      title: `อนุมัติค่าคอมฯ ${card.teamName}?`,
      description: `จ่าย ${baht(total)} และบันทึกลงบัญชี ยกเลิกภายหลังไม่ได้`,
      confirmText: "อนุมัติ",
    });
    if (!ok) return;
    try {
      await authed(`/commissions/${date}/teams/${card.teamId}/approve`,
        { method: "POST", body: JSON.stringify({ expectedTotal: total }) });
    } catch (e) {
      toast((e as Error).message);
    }
    onChanged(); // reload after a failure too: the numbers may have changed
  }

  const save = (path: string) => async (amount: number | null, userIds: string[]) => {
    await authed(`/commissions/${date}/${path}`, { method: "PUT", body: JSON.stringify({ amount, userIds }) });
    onChanged();
  };

  return (
    <ApprovalCard title={card.teamName} count={card.jobs.length} approved={card.approved} onApprove={approve}
      totalLabel="คอมฯ สุทธิรวม" total={total}
      chips={card.shares.map((s) => ({ key: s.userId, name: s.name, pct: s.pct, amount: s.amount }))}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-200 text-sm">
          <thead className="bg-line text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5 text-left font-semibold">รหัสงาน</th>
              <th className="px-4 py-2.5 text-left font-semibold">ข้อมูลลูกค้า & สถานที่</th>
              <th className="px-4 py-2.5 text-left font-semibold">ประเภทงานบริการ</th>
              <th className="px-4 py-2.5 text-left font-semibold">รายชื่อช่าง</th>
              <th className="px-4 py-2.5 text-right font-semibold">คอมฯ สุทธิ</th>
              {editable && <th className="w-28 min-w-28 px-4 py-2.5 text-center font-semibold">จัดการ</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-line align-top">
            <CrewRow title={`คอมฯ เพิ่มเติม · ${card.teamName}`} crew={card.extra.crew} amount={card.extra.amount} technicians={technicians} editable={editable}
              onSave={save(`teams/${card.teamId}/extra`)}>
              <td className="px-4 py-3 font-bold whitespace-nowrap">คอมฯ เพิ่มเติม</td>
              <td colSpan={2} />
            </CrewRow>

            {card.jobs.map((j) => (
              <CrewRow title={`แก้ไข #${j.jobNumber}`} key={j.jobId} crew={j.crew} amount={j.commission} technicians={technicians} editable={editable}
                onSave={save(`jobs/${j.jobId}`)}>
                <td className="px-4 py-3 font-bold whitespace-nowrap">
                  {/* The jobs page searches for this number and clears its date filter */}
                  <Link href={`/jobs?search=${encodeURIComponent(j.jobNumber ?? "")}`} className="underline underline-offset-2">
                    #{j.jobNumber}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <p className="font-bold">{j.customerName}</p>
                  <p className="text-muted">{j.placeName}</p>
                </td>
                <td className="px-4 py-3 text-muted">
                  <ul className="list-disc pl-4">
                    {j.items.map((item, i) => <li key={i}>{describe(item)}</li>)}
                  </ul>
                </td>
              </CrewRow>
            ))}
          </tbody>
        </table>
      </div>
    </ApprovalCard>
  );
}