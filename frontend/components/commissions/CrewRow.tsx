"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { CrewModal } from "@/components/commissions/CrewModal";
import type { Crew } from "@/components/commissions/types";
import { RowActions } from "@/components/ui/RowActions";
import { baht } from "@/components/jobs/types";

type Props = {
  children: React.ReactNode; // the cells before รายชื่อช่าง
  title: string; // of the edit popup
  crew: Crew;
  amount: number;
  technicians: { value: string; label: string }[];
  editable: boolean; // false once paid: no จัดการ column
  onSave: (amount: number | null, userIds: string[]) => Promise<void>;
};

/** A commission row: who shares it, how much, and the edit button. */
export function CrewRow({ children, title, crew, amount, technicians, editable, onSave }: Props) {
  const [editing, setEditing] = useState(false);

  return (
    <tr>
      {children}
      <td className="px-4 py-3 whitespace-nowrap font-semibold">
        {crew.length === 0 ? "-" : <ul>{crew.map((c) => <li key={c.userId}>{c.name}</li>)}</ul>}
      </td>
      <td className="px-4 py-3 text-right font-bold">{baht(amount)}</td>
      {editable && (
        <td className="px-4 py-3">
          <RowActions actions={[{ label: "แก้ไข", icon: Pencil, onClick: () => setEditing(true) }]} />
          {editing && (
            <CrewModal title={title} crew={crew} amount={amount} technicians={technicians}
              onClose={() => setEditing(false)} onSave={onSave} />
          )}
        </td>
      )}
    </tr>
  );
}