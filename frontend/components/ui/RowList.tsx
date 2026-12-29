"use client";

import { Button } from "@/components/ui/Button";
import { Plus, Trash2, type LucideIcon } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";

type InputProps<T> = {
  mode?: "input";
  title: string;
  icon?: LucideIcon;
  rows: T[];
  onChange: (rows: T[]) => void;
  header?: React.ReactNode; // shown under the title, e.g. a type selector
  rowTitle?: (row: T) => string; // shown beside the row number
  create: () => T; // a new empty row
  children: (row: T, update: (patch: Partial<T>) => void) => React.ReactNode; // the fields of one row
};

type ViewProps<T> = {
  mode: "view";
  rows: T[];
  rowTitle: (row: T) => string;
  fields: (row: T) => [label: string, value: React.ReactNode][]; // an empty or false value is left out
  note?: (row: T) => string | null;
  badge?: (row: T) => React.ReactNode; // shown beside the title
};

const box = "rounded-xl border border-l-4 border-line border-l-yellow";
const Number = ({ n }: { n: number }) => (
  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-yellow text-xs font-bold">{n}</span>
);

/** Numbered rows with a yellow edge: editable fields (default), or read-only with mode="view". */
export function RowList<T extends { key: string }>(props: InputProps<T> | ViewProps<T>) {
  if (props.mode === "view") return <ViewRows {...props} />;
  const { title, icon, rows, onChange, create, header, rowTitle, children } = props;
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <SectionTitle icon={icon}>{title}</SectionTitle>
        <Button className="flex items-center gap-1" onClick={() => onChange([...rows, create()])}>
          <Plus size={16} />เพิ่มรายการ
        </Button>
      </div>
      {header}
      {rows.map((row, i) => (
        <div key={row.key} className={`${box} space-y-2 p-3`}>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-bold"><Number n={i + 1} />{rowTitle?.(row)}</span>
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

/** Phone: one value per line under the title. Wider screens: the values sit on the title's right. */
function ViewRows<T extends { key: string }>({ rows, rowTitle, fields, note, badge }: ViewProps<T>) {
  return rows.map((row, i) => (
    <div key={row.key} className={`${box} space-y-3 px-4 py-3 text-sm shadow-sm sm:space-y-3`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Number n={i + 1} />
          <b className="text-base">{rowTitle(row)}</b>
          {badge?.(row)}
        </div>
        <div className="flex flex-col gap-2 pl-2 sm:flex-row sm:flex-wrap sm:gap-x-4 sm:pl-0">
          {fields(row).filter(([, value]) => value).map(([label, value]) => (
            <p key={label}><span className="text-muted/50 sm:text-muted">{label}: </span><b>{value}</b></p>
          ))}
        </div>
      </div>
      {note?.(row) && <p className="pl-2 sm:pl-0"><span className="text-muted/50 sm:text-muted">หมายเหตุ: </span><b>{note(row)}</b></p>}
    </div>
  ));
}