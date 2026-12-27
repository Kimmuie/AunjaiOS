"use client";

import { Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Pagination } from "@/components/ui/Pagination";

export type Column<T> = { header: string; cell: (row: T) => React.ReactNode };

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  searchText: (row: T) => string;
  filter?: { label: string; options: { value: string; label: string }[]; match: (row: T, value: string) => boolean };
  top?: React.ReactNode; // your own filter bar, replaces the built-in search
  toolbar?: React.ReactNode; // extra controls, e.g. a sort dropdown
  add?: { label: string; onClick: () => void };
  onEdit?: (row: T) => void;
  canEdit?: (row: T) => boolean;
  pinned?: T[]; // always on top: ignores search, filter and pages
  pageSize?: number;
};

export function DataList<T>({ columns, rows, rowKey, searchText, filter, toolbar, top, add, onEdit, canEdit, pinned = [], pageSize = 10 }: Props<T>) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(1);

  const found = rows.filter((row) =>
    searchText(row).toLowerCase().includes(search.trim().toLowerCase()) &&
    (!selected || !filter || filter.match(row, selected)));
  const pages = Math.max(1, Math.ceil(found.length / pageSize));
  const current = Math.min(page, pages);
  const visible = [...pinned, ...found.slice((current - 1) * pageSize, current * pageSize)];

  return (
    <div>
      {top ? <div className="rounded-t-xl border-x border-t border-line bg-white p-3">{top}</div> : <div className="rounded-t-xl border-x border-t border-line bg-white p-4 flex flex-wrap gap-3">
        <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-line bg-page px-3">
          <Search size={16} />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="ค้นหาชื่อรายการ" aria-label="ค้นหา" className="w-full bg-transparent py-2 text-sm outline-none" />
        </label>
        {toolbar}
        {filter && (
          <Dropdown title={filter.label} value={selected} className="min-w-52" 
            options={[{ value: "", label: "ทั้งหมด" }, ...filter.options]}
            onChange={(v) => { setSelected(v); setPage(1); }} />
        )}
        {add && (
          <Button onClick={add.onClick} className="flex items-center gap-2"><Plus size={16} />{add.label}</Button>
        )}
      </div>}

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full whitespace-nowrap text-sm">
          <thead className="bg-navy text-white">
            <tr>
              {columns.map((c) => <th key={c.header} className="px-4 py-3 text-center first:text-left">{c.header}</th>)}
              {onEdit && <th className="px-4 py-3">จัดการ</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={rowKey(row)} className="border-t border-line font-semibold align-top">
                {columns.map((c) => <td key={c.header} className="px-4 py-3 text-center first:text-left">{c.cell(row)}</td>)}
                {onEdit && (
                  <td className="px-4 py-2 text-center">
                    {canEdit?.(row) !== false && <Button variant="secondary" aria-label="แก้ไข" className="p-2!" onClick={() => onEdit(row)}>
                      <Pencil size={14} />
                    </Button>}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {found.length === 0 && <p className="p-6 text-center text-muted ">ไม่พบรายการ</p>}
      </div>

      <div className="border-x border-b border-line bg-white px-4 py-3 rounded-b-xl ">
          <Pagination page={current} pageSize={pageSize} total={found.length} onChange={setPage} />
      </div>    
    </div>
  );
}