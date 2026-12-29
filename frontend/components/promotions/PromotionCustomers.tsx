"use client";

import Link from "next/link";
import { useState } from "react";
import { typeLabel } from "@/components/customers/shared";
import type { PromotionCustomer } from "@/components/promotions/types";
import { DataList } from "@/components/ui/DataList";
import { Dropdown } from "@/components/ui/Dropdown";
import { cn } from "@/lib/cn";

type Props = {
  rows: PromotionCustomer[]; goal: number; isCard: boolean;
  selected?: string; startAt?: string; onSelect: (code: string) => void;
  onLeave: () => void; // closes the popup before going to another page
};

type Sort = { value: string; label: string; key: "stamps" | "times"; direction: 1 | -1 };
const usedSorts: Sort[] = [
  { value: "used-desc", label: "สิทธิ์ที่ถูกใช้ มากไปน้อย", key: "times", direction: -1 },
  { value: "used-asc", label: "สิทธิ์ที่ถูกใช้ น้อยไปมาก", key: "times", direction: 1 },
];
const cardSorts: Sort[] = [
  { value: "stamps-desc", label: "ความคืบหน้า มากไปน้อย", key: "stamps", direction: -1 },
  { value: "stamps-asc", label: "ความคืบหน้า น้อยไปมาก", key: "stamps", direction: 1 },
  ...usedSorts,
];

/** Who has used, or is collecting for, one promotion. */
export function PromotionCustomers({ rows, goal, isCard, selected, startAt, onSelect, onLeave }: Props) {
  const sorts = isCard ? cardSorts : usedSorts;
  const [order, setOrder] = useState(sorts[0].value);
  const sort = sorts.find((s) => s.value === order) ?? sorts[0];
  const sorted = [...rows].sort((a, b) => sort.direction * (a[sort.key] - b[sort.key]));

  // key: the table starts again when the customers arrive, so startKey can find its page
  return (
    <DataList key={rows.length ? "loaded" : "empty"} rows={sorted} rowKey={(c) => c.code} pageSize={4} startKey={startAt}
      searchText={(c) => `${c.code} ${c.name} ${c.phone} ${c.lineId ?? ""} ${c.facebook ?? ""} ${c.places.join(" ")}`}
      searchPlaceholder="ค้นหาชื่อลูกค้า, เบอร์โทร, ที่อยู่"
      toolbar={<Dropdown title="เรียงตาม" options={sorts} value={order} onChange={setOrder} className="min-w-64" />}
      selectedKey={selected} onRowClick={isCard ? (c) => onSelect(c.code) : undefined}
      columns={[
        { header: "รหัสลูกค้า", cell: (c) => (
          // A modal left open would block the next page, so it is closed first.
          <Link href={`/customers?search=${encodeURIComponent(c.code)}`} className="underline underline-offset-4"
            onClick={(e) => { e.stopPropagation(); onLeave(); }}>#{c.code}</Link>) },
        { header: "ข้อมูลลูกค้า", cell: (c) => (
          <div className="text-left font-normal">
            {isCard ? <button type="button" className="cursor-pointer text-left font-bold">{c.name}</button> : <b>{c.name}</b>}
            <p>{typeLabel[c.type]}</p>
            {c.type === "Company" && c.taxId && <p>เลขกำกับภาษี: {c.taxId}</p>}
            {c.type === "Company" && c.companyAddress && <p className="max-w-64 whitespace-normal">ที่อยู่บริษัท: {c.companyAddress}</p>}
            <p>โทร: {c.phone}</p>
            {c.lineId && <p>LINE: {c.lineId}</p>}{c.facebook && <p>FB: {c.facebook}</p>}
          </div>) },
        // { header: "ที่อยู่ติดตั้ง", cell: (c) => (
        //   <ul className="min-w-48 list-inside list-disc whitespace-normal text-left font-normal">
        //     {c.places.map((place, i) => <li key={i}>{place}</li>)}
        //   </ul>) },
        ...(isCard ? [{ header: "ความคืบหน้า", cell: (c: PromotionCustomer) => (
          <span role="img" aria-label={`${c.stamps} จาก ${goal}`} className="inline-flex max-w-40 flex-wrap justify-center gap-1">
            {Array.from({ length: goal }, (_, i) => (
              <span key={i} className={cn("size-2 rounded-full", i < c.stamps ? "bg-yellow" : "bg-line")} />
            ))}
          </span>) }] : []),
        { header: "สิทธิ์ที่ถูกใช้", cell: (c) => `${c.times} ครั้ง` },
      ]} />
  );
}