"use client";

import { useState } from "react";
import { ServicePricing } from "@/components/settings/ServicePricing";
import { LedgerList } from "@/components/settings/LedgerList";
import { NameList } from "@/components/settings/NameList";
import { DocumentSettings } from "@/components/settings/DocumentSettings";

const tabs = [
  { key: "services", label: "บริการ" },
  { key: "ledger", label: "บัญชี" },
  { key: "equipment", label: "อุปกรณ์" },
  { key: "documents", label: "เอกสาร" },
] as const;

export default function SettingsPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("services");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">ตั้งค่าข้อมูลระบบ</h1>
          <p className="text-sm text-muted">กำหนดราคามาตรฐานต่างๆ และหมวดหมู่ที่จัดเก็บ</p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-lg border border-line p-1 text-sm">
           {tabs.map(({ key, label }) => (
            <button key={key} type="button" onClick={() => setTab(key)} aria-pressed={tab === key}
              className={`cursor-pointer whitespace-nowrap rounded-md px-4 py-1.5 font-semibold ${tab === key ? "bg-navy text-white" : "hover:bg-soft"}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      {tab === "services" ? <ServicePricing />
        : tab === "ledger" ? <LedgerList />
        : tab === "documents" ? <DocumentSettings />
        : <NameList />}
    </div>
  );
}