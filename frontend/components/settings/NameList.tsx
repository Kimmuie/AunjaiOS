"use client";

import { useEffect, useState } from "react";
import { toast } from "@/components/ui/Alert";
import { DataList, type Column } from "@/components/ui/DataList";
import { FormModal } from "@/components/ui/FormModal";
import { authed } from "@/lib/session";

type Row = { id: string; name: string; categoryId?: string; categoryName?: string };

// One entry per tab. All three are "a name, sometimes with a category".
export const nameLists = {
  categories: { path: "/settings/ledger/categories", header: "ชื่อหมวดหมู่", add: "สร้างหมวดหมู่การเงิน", withCategory: false, locked: ["ค่าพนักงาน", "ค่าบริการ"] },
  items: { path: "/settings/ledger/items", header: "ชื่อรายการ", add: "สร้างรายการการเงิน", withCategory: true, locked: [] },
  equipment: { path: "/equipment", header: "ชื่ออุปกรณ์", add: "สร้างรายการอุปกรณ์", withCategory: false, locked: [] },
};

export function NameList({ kind }: { kind: keyof typeof nameLists }) {
  const { path, header, add, withCategory, locked } = nameLists[kind];
  const [rows, setRows] = useState<Row[]>([]);
  const [categories, setCategories] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | "new">();

  const fail = (e: Error) => toast(e.message);
  const load = () => authed<Row[]>(path).then(setRows, fail);

  useEffect(() => {
    load();
    if (withCategory) authed<Row[]>(nameLists.categories.path).then(setCategories, fail);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- the tab is remounted when kind changes

  const isLocked = (r: Row) => (locked as string[]).includes(r.name);
  const columns: Column<Row>[] = [
    { header, cell: (r) => <span className={isLocked(r) ? "text-red-text" : ""}>{r.name}</span> },
    ...(withCategory ? [{ header: "หมวดหมู่", cell: (r: Row) => r.categoryName }] : []),
  ];
  const row = editing === "new" ? undefined : editing;

  async function save(v: Record<string, string>) {
    await authed(row ? `${path}/${row.id}` : path, { method: row ? "PUT" : "POST", body: JSON.stringify(v) });
    toast("บันทึกแล้ว");
    await load();
  }

  async function remove() {
    await authed(`${path}/${row!.id}`, { method: "DELETE" });
    toast("ปิดใช้งานแล้ว");
    await load();
  }

  function open(next: Row | "new") {
    if (withCategory && categories.length === 0) return toast("กรุณาสร้างหมวดหมู่การเงินก่อน");
    setEditing(next);
  }

  return (
    <>
      <DataList columns={columns} rows={rows} rowKey={(r) => r.id} searchText={(r) => `${r.name} ${r.categoryName ?? ""}`}
        add={{ label: add, onClick: () => open("new") }} onEdit={open} canEdit={(r) => !isLocked(r)} />
      {editing && (
        <FormModal title={row ? `แก้ไข ${row.name}` : add} onClose={() => setEditing(undefined)} onSubmit={save}
          onDeactivate={row ? remove : undefined}
          fields={[
            { name: "name", label: header, required: true, defaultValue: row?.name },
            ...(withCategory ? [{ name: "categoryId", label: "หมวดหมู่", required: true, defaultValue: row?.categoryId,
              options: categories.map((c) => ({ value: c.id, label: c.name })) }] : []),
          ]} />
      )}
    </>
  );
}
