"use client";

import { ExternalLink, Eye, Pencil } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CustomerModal } from "@/components/customers/CustomerModal";
import { CustomerView } from "@/components/customers/CustomerView";
import { typeLabel, type Customer } from "@/components/customers/shared";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataList } from "@/components/ui/DataList";
import { Dropdown } from "@/components/ui/Dropdown";
import { authed } from "@/lib/session";

type Page = { items: Customer[]; totalCount: number };

const sorts = [
  { value: "CodeDesc", label: "รหัสลูกค้า (มากไปน้อย)" },
  { value: "CodeAsc", label: "รหัสลูกค้า (น้อยไปมาก)" },
  { value: "CountDesc", label: "จำนวนครั้ง (มากไปน้อย)" },
  { value: "CountAsc", label: "จำนวนครั้ง (น้อยไปมาก)" },
  { value: "NameAsc", label: "ชื่อ (ก-ฮ)" },
  { value: "Newest", label: "ล่าสุด" },
];
const linkPill = "inline-flex items-center gap-2 rounded-full border border-line bg-soft px-4 py-1";

async function fetchAll(sort: string) {
  const all: Customer[] = [];
  for (let page = 1; ; page++) {
    const r = await authed<Page>(`/customers?sort=${sort}&page=${page}&pageSize=100`);
    all.push(...r.items);
    if (r.items.length === 0 || all.length >= r.totalCount) return all;
  }
}

export default function CustomersPage() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [stats, setStats] = useState<{ totalCustomers: number; repeatCustomers: number }>();
  const [sort, setSort] = useState("CodeDesc");
  const [version, setVersion] = useState(0); // bump to reload
  const [editing, setEditing] = useState<Customer | "new">();
  const [viewing, setViewing] = useState<Customer>();

  useEffect(() => {
    const fail = (e: Error) => toast(e.message);
    const direction = sort === "CountAsc" ? 1 : sort === "CountDesc" ? -1 : 0;
    // The API cannot sort by visit count, so those two are sorted here.
    fetchAll(direction ? "CodeAsc" : sort).then(
      (list) => setRows(direction ? list.sort((a, b) => direction * (a.serviceCount - b.serviceCount)) : list), fail);
    authed<NonNullable<typeof stats>>("/customers/stats").then(setStats, fail);
  }, [sort, version]);

  const cards = [
    { label: "ลูกค้าทั้งหมดในระบบ", value: stats?.totalCustomers, color: "text-green-text" },
    { label: "ใช้บริการซ้ำ", value: stats?.repeatCustomers, color: "text-green-text" },
    { label: "ครบกำหนดล้างแอร์", value: undefined, color: "text-red-text" }, // TODO: needs service schedules
  ];

  // A preview only: the server assigns the real number when saving.
  const nextCode = `CUS-${String(Math.max(0, ...rows.map((c) => Number(c.code.split("-")[1]) || 0)) + 1).padStart(6, "0")}`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">ฐานข้อมูลลูกค้า</h1>
        <p className="text-sm text-muted">ระบบจัดเก็บข้อมูลลูกค้า ประวัติการให้บริการ และสิทธิ์โปรโมชั่น</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((s) => (
          <Card key={s.label}>
            <p className="text-sm text-muted">{s.label}</p>
            <p className={`text-2xl font-bold ${s.color}`}>{s.value?.toLocaleString() ?? "-"} <span className="text-sm font-normal">ราย</span></p>
          </Card>
        ))}
      </div>
      <DataList rows={rows} rowKey={(c) => c.id} pageSize={6}
        searchText={(c) => `${c.code} ${c.name} ${c.contactPhone} ${c.lineId ?? ""} ${c.facebook ?? ""} ${c.places.map((p) => p.placeName).join(" ")}`}
        toolbar={<Dropdown title="เรียงตาม" options={sorts} value={sort} onChange={setSort} className="min-w-64" />}
        filter={{ label: "ประเภทลูกค้า", match: (c, v) => c.type === v,
          options: Object.entries(typeLabel).map(([value, label]) => ({ value, label })) }}
        add={{ label: "สร้างข้อมูลลูกค้า", onClick: () => setEditing("new") }}
        columns={[
          { header: "รหัสลูกค้า", cell: (c) => `#${c.code}` },
          { header: "ข้อมูลลูกค้า", cell: (c) => (
            <div className="text-left font-normal">
              <b>{c.name}</b><p>{typeLabel[c.type]}</p>
              {c.type === "Company" && c.taxId && <p>เลขกำกับภาษี: {c.taxId}</p>}
              {c.type === "Company" && c.companyAddress && <p className="max-w-64 whitespace-normal">ที่อยู่บริษัท: {c.companyAddress}</p>}<p>โทร: {c.contactPhone}</p>
              {c.lineId && <p>LINE: {c.lineId}</p>}{c.facebook && <p>FB: {c.facebook}</p>}
            </div>) },
          { header: "ที่อยู่ติดตั้ง", cell: (c) => (
            <ul className="min-w-64 list-inside list-disc whitespace-normal text-left font-normal">
              {c.places.map((p) => <li key={p.id}>{p.placeName}</li>)}
            </ul>) },
          // TODO: the jobs and promotions pages should read ?search= and filter by it.
          { header: "ประวัติบริการ", cell: (c) => (
            <Link className={linkPill} href={`/jobs?search=${encodeURIComponent(c.name)}`}>{c.serviceCount} ครั้ง<ExternalLink size={14} /></Link>) },
          { header: "โปรโมชั่น", cell: (c) => (
            <Link className={linkPill} href={`/promotions?search=${encodeURIComponent(c.name)}`}>ดูโปรโมชั่น<ExternalLink size={14} /></Link>) },
          { header: "จัดการ", cell: (c) => (
            <div className="flex justify-center gap-2">
              <Button variant="secondary" aria-label="ดูข้อมูล" className="p-2!" onClick={() => setViewing(c)}><Eye size={14} /></Button>
              <Button variant="secondary" aria-label="แก้ไข" className="p-2!" onClick={() => setEditing(c)}><Pencil size={14} /></Button>
            </div>) },
        ]} />
      {editing && (
        <CustomerModal nextCode={nextCode} customer={editing === "new" ? undefined : editing}
          onClose={() => setEditing(undefined)} onSaved={() => setVersion((v) => v + 1)} />
      )}
      {viewing && <CustomerView customer={viewing} onClose={() => setViewing(undefined)} />}
    </div>
  );
}