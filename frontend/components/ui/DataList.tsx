"use client";

import { Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/Dropdown";
import { Pagination } from "@/components/ui/Pagination";
import { RowActions, type RowAction } from "@/components/ui/RowActions";
import { cn } from "@/lib/cn";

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
  actions?: (row: T) => RowAction[]; // more buttons under จัดการ, after the edit button
  pinned?: T[]; // always on top: ignores search, filter and pages
  pageSize?: number;
  actionColumns?: 2;
  searchPlaceholder?: string;
  onRowClick?: (row: T) => void;
  selectedKey?: string; // highlighted
  startKey?: string; // open on the page that holds this row (rows must be there on the first render)
  search?: string; // pass both to control the search box from the page
  onSearch?: (text: string) => void;
};

export function DataList<T>({ columns, rows, rowKey, searchText, filter, toolbar, top, add, onEdit, canEdit, actions, pinned = [], pageSize = 10, actionColumns, searchPlaceholder = "ค้นหาชื่อรายการ", onRowClick, selectedKey, startKey, search: given, onSearch }: Props<T>) {
  const [own, setOwn] = useState("");
  const search = given ?? own;
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(() => {
    const at = startKey ? rows.findIndex((row) => rowKey(row) === startKey) : -1;
    return at < 0 ? 1 : Math.floor(at / pageSize) + 1;
  });

  const found = rows.filter((row) =>
    searchText(row).toLowerCase().includes(search.trim().toLowerCase()) &&
    (!selected || !filter || filter.match(row, selected)));
  const pages = Math.max(1, Math.ceil(found.length / pageSize));
  const current = Math.min(page, pages);
  const visible = [...pinned, ...found.slice((current - 1) * pageSize, current * pageSize)];

  const manage = !!(onEdit || actions); // is there a จัดการ column?
  const buttons = (row: T): RowAction[] => [
    ...(onEdit && canEdit?.(row) !== false ? [{ label: "แก้ไข", icon: Pencil, onClick: () => onEdit(row) }] : []),
    ...(actions?.(row) ?? []),
  ];

  return (
    <div>
      {top ? <div className="rounded-t-xl border-x border-t border-line bg-white p-3">{top}</div> : <div className="rounded-t-xl border-x border-t border-line bg-white p-4 flex flex-wrap gap-3">
        <label className="flex min-w-48 flex-1 items-center gap-2 rounded-lg border border-line bg-page px-3">
          <Search size={16} />
          <input value={search} onChange={(e) => { setOwn(e.target.value); onSearch?.(e.target.value); setPage(1); }}
            placeholder={searchPlaceholder} aria-label="ค้นหา" className="w-full bg-transparent py-2 text-sm outline-none" />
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
              {manage && <th className="px-4 py-3">จัดการ</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={rowKey(row)} onClick={onRowClick && (() => onRowClick(row))}
                className={cn("border-t border-line font-semibold align-top", onRowClick && "cursor-pointer hover:bg-soft",
                  rowKey(row) === selectedKey && "bg-soft")}>
                {columns.map((c) => <td key={c.header} className="px-4 py-3 text-center first:text-left">{c.cell(row)}</td>)}
                {manage && <td className="px-4 py-2"><RowActions actions={buttons(row)} columns={actionColumns} /></td>}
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