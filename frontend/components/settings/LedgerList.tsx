"use client";

import { useEffect, useState } from "react";
import { categoryColors, type Category } from "@/components/finance/types";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { DataList } from "@/components/ui/DataList";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { RowList } from "@/components/ui/RowList";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { NotepadText } from "lucide-react";

type Item = { id: string; name: string; categoryId: string };
type Draft = { key: string; id?: string; name: string }; // one item row in the form; no id = not saved yet

const CATEGORIES = "/settings/ledger/categories";
const ITEMS = "/settings/ledger/items";
const locked = ["ค่าพนักงาน", "ค่าบริการ"]; // system categories: items can change, the category cannot

const colorText: Record<string, string> = { Gray: "text-muted", Red: "text-red", Yellow: "text-yellow", Green: "text-green" };

/** The บัญชี tab: each category with its items. One popup edits both. */
export function LedgerList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<Category | "new">();

  const load = () => Promise.all([
    authed<Category[]>(CATEGORIES).then(setCategories),
    authed<Item[]>(ITEMS).then(setItems),
  ]).then(() => {}, (e: Error) => toast(e.message));
  useEffect(() => { load(); }, []);

  const itemsOf = (c: Category) => items.filter((i) => i.categoryId === c.id);

  return (
    <>
      <DataList rows={categories} rowKey={(c) => c.id}
        searchText={(c) => `${c.name} ${itemsOf(c).map((i) => i.name).join(" ")}`}
        add={{ label: "สร้างหมวดหมู่", onClick: () => setEditing("new") }}
        onEdit={setEditing}
        columns={[
          { header: "หมวดหมู่", cell: (c) => c.name },
          { header: "รายการ", cell: (c) => itemsOf(c).length === 0 ? "-" : (
            <ul className="mx-auto w-fit min-w-48 list-disc whitespace-normal pl-4 text-left font-normal">
              {itemsOf(c).map((i) => <li key={i.id}>{i.name}</li>)}
            </ul>) },
          { header: "สีข้อความ", cell: (c) => <span className={colorText[c.color]}>{categoryColors[c.color]?.label}</span> },
        ]} />
      {editing && (
        <CategoryModal category={editing === "new" ? undefined : editing}
          items={editing === "new" ? [] : itemsOf(editing)}
          onClose={() => setEditing(undefined)} onChanged={load} />
      )}
    </>
  );
}

type ModalProps = { category?: Category; items: Item[]; onClose: () => void; onChanged: () => Promise<void> };

function CategoryModal({ category, items, onClose, onChanged }: ModalProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [color, setColor] = useState(category?.color ?? "Gray");
  const [rows, setRows] = useState<Draft[]>(() => items.map((i) => ({ key: i.id, id: i.id, name: i.name })));
  // What the server holds now. Updated after each request, so saving again after an error repeats nothing.
  const [saved] = useState(() => ({ id: category?.id, name: category?.name, color: category?.color, items: new Map(items.map((i) => [i.id, i.name])) }));
  const [busy, setBusy] = useState(false);
  const isLocked = !!category && locked.includes(category.name);
  const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

  async function run(work: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await work();
      toast(done);
      onClose();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
    await onChanged();
  }

  async function removeItem(id: string) {
    await authed(`${ITEMS}/${id}`, { method: "DELETE" });
    saved.items.delete(id);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || rows.some((r) => !r.name.trim())) return toast("กรุณากรอกชื่อให้ครบ");

    run(async () => {
      if (!saved.id) saved.id = (await authed<Category>(CATEGORIES, json("POST", { name, color }))).id;
      else if (name !== saved.name || color !== saved.color) await authed(`${CATEGORIES}/${saved.id}`, json("PUT", { name, color }));
      saved.name = name;
      saved.color = color;

      // Removals first, so a removed name can be used again.
      for (const id of [...saved.items.keys()]) if (!rows.some((r) => r.id === id)) await removeItem(id);
      for (const row of rows) {
        const body = { name: row.name, categoryId: saved.id };
        if (!row.id) row.id = (await authed<Item>(ITEMS, json("POST", body))).id;
        else if (saved.items.get(row.id) !== row.name) await authed(`${ITEMS}/${row.id}`, json("PUT", body));
        saved.items.set(row.id, row.name);
      }
    }, "บันทึกแล้ว");
  }

  async function deactivate() {
    const ok = await confirmAlert({ title: "ปิดใช้งานหมวดหมู่นี้?", description: "รายการทั้งหมดในหมวดหมู่นี้จะถูกปิดใช้งานด้วย", confirmText: "ปิดใช้งาน" });
    if (!ok) return;
    run(async () => {
      for (const id of [...saved.items.keys()]) await removeItem(id);
      await authed(`${CATEGORIES}/${saved.id}`, { method: "DELETE" });
    }, "ปิดใช้งานแล้ว");
  }

  return (
    <Modal title={category ? `แก้ไขหมวดหมู่` : "สร้างหมวดหมู่"} showClose onClose={onClose}>
      <form onSubmit={save}>
        <div className={`space-y-4 p-6 pb-8 ${rows.length > 3 ? "max-h-[70dvh] overflow-y-auto" : ""}`}>
          <TextField label="ชื่อหมวดหมู่" required maxLength={100} value={name} disabled={isLocked}
            onChange={(e) => setName(e.target.value)} />
          <div className="text-sm font-semibold text-muted">
            สีข้อความ <span className="text-red">*</span>
            <Dropdown size="md" className="mt-1" value={color} onChange={setColor}
              options={Object.entries(categoryColors).map(([value, c]) => ({ value, label: c.label }))} />
          </div>
          <RowList icon={NotepadText} title="รายการ" rows={rows} onChange={setRows} create={() => ({ key: String(Math.random()), name: "" })}>
            {(row, update) => (
              <TextField label="ชื่อรายการ" required maxLength={200} value={row.name}
                onChange={(e) => update({ name: e.target.value })} />
            )}
          </RowList>
        </div>
        <footer className="flex justify-between border-t border-line px-6 py-4">
          <div className="flex gap-2">
            {/* <Button variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
            {category && !isLocked && <Button variant="danger" disabled={busy} onClick={deactivate}>ปิดใช้งาน</Button>}
          </div>
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}