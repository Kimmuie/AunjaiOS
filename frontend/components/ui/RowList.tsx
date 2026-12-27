"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

type Props<T> = {
  title: string;
  rows: T[];
  onChange: (rows: T[]) => void;
  header?: React.ReactNode; // shown under the title, e.g. a type selector
  rowTitle?: (row: T) => string; // shown beside the row number
  create: () => T; // a new empty row
  children: (row: T, update: (patch: Partial<T>) => void) => React.ReactNode; // the fields of one row
};

/** Numbered, removable rows of fields with a yellow edge. */
export function RowList<T extends { key: string }>({ title, rows, onChange, create, header, rowTitle, children }: Props<T>) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-bold">{title}</h3>
        <Button className="flex items-center gap-1" onClick={() => onChange([...rows, create()])}>
          <Plus size={16} />เพิ่มรายการ
        </Button>
      </div>
      {header}
      {rows.map((row, i) => (
        <div key={row.key} className="space-y-2 rounded-xl border border-l-4 border-line border-l-yellow p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold">
              <span className="flex size-6 items-center justify-center rounded-full bg-yellow text-xs">{i + 1}</span>
              {rowTitle?.(row)}
            </span>
            <button type="button" aria-label={`ลบรายการที่ ${i + 1}`} className="cursor-pointer hover:text-red-text"
              onClick={() => onChange(rows.filter((r) => r.key !== row.key))}>
              <Trash2 size={16} />
            </button>
          </div>
          {children(row, (patch) => onChange(rows.map((r) => (r.key === row.key ? { ...r, ...patch } : r))))}
        </div>
      ))}
    </section>
  );
}
