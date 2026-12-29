"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { FinanceModal } from "@/components/finance/FinanceModal";
import { pillOf, type Category, type FinanceRow, type Item } from "@/components/finance/types";
import { baht, thaiDate, today } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { DataList } from "@/components/ui/DataList";
import { Dropdown } from "@/components/ui/Dropdown";
import { Pill } from "@/components/ui/Pill";
import { authed } from "@/lib/session";

const noSubscribe = () => () => {};

const kinds = [
  { value: "", label: "ทั้งหมด" },
  { value: "income", label: "รายรับ" },
  { value: "expense", label: "รายจ่าย" },
];

/** Where a row was made, and what it is called in the table. */
function linkOf(row: FinanceRow) {
  const day = thaiDate(row.date);
  if (row.source === "Job") return { href: `/jobs?search=${encodeURIComponent(row.title)}`, text: `#${row.title}` };
  if (row.source === "Commission") return { href: `/commissions?date=${row.date}`, text: `#ค่าคอมมิชชั่นช่าง-${row.title}-วันที่ ${day}` };
  if (row.source === "Monthly") return { href: `/commissions?date=${row.date}`, text: `#ค่าใช้จ่ายรายเดือน-วันที่ ${day}` };
  return null;
}

export default function FinancePage() {
  // "Today" is only known in the browser, so the server renders an empty date.
  const now = useSyncExternalStore(noSubscribe, today, () => "");
  const [pickedFrom, setFrom] = useState<string | null>(null); // null = not picked yet, "" = cleared
  const [pickedTo, setTo] = useState<string | null>(null);
  const from = pickedFrom ?? now;
  const to = pickedTo ?? now;
  const [rows, setRows] = useState<FinanceRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [category, setCategory] = useState("");
  const [kind, setKind] = useState("");
  const [editing, setEditing] = useState<FinanceRow | "new">();
  const [version, setVersion] = useState(0); // bump to reload

  useEffect(() => {
    const fail = (e: Error) => toast(e.message);
    authed<Category[]>("/settings/ledger/categories").then(setCategories, fail);
    authed<Item[]>("/settings/ledger/items").then(setItems, fail);
  }, []);

  useEffect(() => {
    if (!now) return;
    let current = true; // ignore a slow answer for dates that are no longer chosen
    const query = new URLSearchParams();
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    authed<FinanceRow[]>(`/finance?${query}`).then(
      (r) => current && setRows(r),
      (e: Error) => current && toast(e.message));
    return () => { current = false; };
  }, [now, from, to, version]);

  // The three cards follow the dates only. Search and the dropdowns narrow the table.
  const income = rows.reduce((sum, r) => sum + Math.max(r.amount, 0), 0);
  const expense = rows.reduce((sum, r) => sum + Math.min(r.amount, 0), 0);
  const profit = income + expense;
  const cards = [
    { label: "รายรับรวม", value: income, color: "text-green" },
    { label: "รายจ่ายรวม", value: expense, color: "text-red" },
    { label: "กำไรสุทธิ", value: profit, color: profit < 0 ? "text-red" : "text-green" },
  ];

  const shown = rows.filter((r) =>
    (!category || r.categoryName === category) &&
    (!kind || (kind === "income" ? r.amount > 0 : r.amount < 0)));

  const dateBox = (label: string, value: string, set: (v: string) => void) => (
    <label className="flex items-center gap-2 rounded-lg border border-line bg-page px-3 text-sm">
      <span className="text-muted">{label}:</span>
      <input type="date" value={value} onChange={(e) => set(e.target.value)} onClick={(e) => e.currentTarget.showPicker()}
        className="cursor-pointer bg-transparent py-2 outline-none" />
    </label>
  );

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">จัดการรายรับ - รายจ่าย (Revenue Management)</h1>
        <p className="text-sm text-muted">ระบบบริหารกระแสเงินสด ค่าใช้จ่ายอะไหล่ ค่าน้ำมันเชื้อเพลิง ค่าคอมมิชชั่นช่าง และวิเคราะห์กำไรสุทธิ</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Card key={c.label}>
            <p className="text-sm font-semibold text-muted">{c.label}</p>
            <p className={`text-2xl font-bold ${c.color}`}>{baht(c.value)}</p>
          </Card>
        ))}
      </div>

      <DataList rows={shown} rowKey={(r) => r.key}
        searchText={(r) => `${linkOf(r)?.text ?? r.title} ${r.note ?? ""}`}
        add={{ label: "สร้างค่าใช้จ่าย", onClick: () => setEditing("new") }}
        onEdit={setEditing} canEdit={(r) => r.source === "Manual"}
        toolbar={<>
          <Dropdown title="หมวดหมู่" value={category} onChange={setCategory} className="min-w-48"
            options={[{ value: "", label: "ทั้งหมด" }, ...categories.map((c) => ({ value: c.name, label: c.name }))]} />
          <Dropdown title="ยอดเงิน" value={kind} onChange={setKind} options={kinds} className="min-w-44" />
          {dateBox("เริ่มต้น", from, setFrom)}
          {dateBox("สิ้นสุด", to, setTo)}
        </>}
        columns={[
          { header: "วันที่", cell: (r) => <span className="font-normal text-muted">{thaiDate(r.date)}</span> },
          { header: "รายการ", cell: (r) => {
            const link = linkOf(r);
            return (
              <div className="mx-auto w-full text-left">
                {link ? (
                  <Link href={link.href} className="flex items-center gap-1.5 underline underline-offset-2">
                    {link.text}
                  </Link>
                ) : r.title}
                {r.note && <p className="whitespace-normal text-xs font-normal text-muted">{r.note}</p>}
              </div>
            );
          } },
          { header: "หมวดหมู่", cell: (r) => <Pill label={r.categoryName} color={pillOf(categories.find((c) => c.name === r.categoryName)?.color)} className="mx-auto w-fit min-w-28" /> },
          { header: "ยอดเงิน", cell: (r) => (
            <span className={r.amount < 0 ? "text-red" : "text-green"}>{r.amount > 0 ? "+" : ""}{baht(r.amount)}</span>
          ) },
        ]} />

      {editing && (
        <FinanceModal row={editing === "new" ? undefined : editing} categories={categories} items={items}
          onClose={() => setEditing(undefined)} onSaved={() => setVersion((v) => v + 1)} />
      )}
    </div>
  );
}