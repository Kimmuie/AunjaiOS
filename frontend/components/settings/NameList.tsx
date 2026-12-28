"use client";

import { useEffect, useState } from "react";
import { toast } from "@/components/ui/Alert";
import { DataList } from "@/components/ui/DataList";
import { FormModal } from "@/components/ui/FormModal";
import { authed } from "@/lib/session";

type Row = { id: string; name: string };
const path = "/equipment";

/** The equipment tab: a list of names. */
export function NameList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [editing, setEditing] = useState<Row | "new">();

  const load = () => authed<Row[]>(path).then(setRows, (e: Error) => toast(e.message));
  useEffect(() => { load(); }, []);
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

  return (
    <>
      <DataList columns={[{ header: "ชื่ออุปกรณ์", cell: (r) => r.name }]} rows={rows} rowKey={(r) => r.id} searchText={(r) => r.name}
        add={{ label: "สร้างรายการอุปกรณ์", onClick: () => setEditing("new") }} onEdit={setEditing} />
      {editing && (
        <FormModal title={row ? `แก้ไข ${row.name}` : "สร้างรายการอุปกรณ์"} onClose={() => setEditing(undefined)} onSubmit={save}
          onDeactivate={row ? remove : undefined}
          fields={[{ name: "name", label: "ชื่ออุปกรณ์", required: true, defaultValue: row?.name }]} />
      )}
    </>
  );
}