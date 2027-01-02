"use client";

import { useEffect, useState } from "react";
import { toast } from "@/components/ui/Alert";
import { DataList, type Column } from "@/components/ui/DataList";
import { FormModal, type FormField } from "@/components/ui/FormModal";
import { authed } from "@/lib/session";

type Commission = "Percent" | "Fixed";
type Rule = { tierType: string; commissionType: Commission; commissionValue: number; warrantyMonths: number | null; serviceScheduleMonths: number | null };
type Tier = { tierType: string; price: number | null; isCustomPrice: boolean };
type Service = { id: string; code: string; name: string; acType: string; btuMin: number | null; btuMax: number | null; isActive: boolean; tiers: Tier[] };
type RuleKey = "commission" | "warranty" | "schedule";
type Row = { id: string; label: string; service?: Service; rule?: RuleKey };

const tierTypes = [
  ["Normal", "ธรรมดา"], ["Special", "พิเศษ"], ["CoilHang", "แขวนคอยล์"], ["MajorWash", "ตัดล้างใหญ่"],
  ["Repair", "ซ่อม"], ["Uninstall", "ถอดแอร์"], ["Install", "ติดตั้ง"], ["Inspect", "ตรวจเช็ค"],
];
const acTypes = [
  { value: "Wall", label: "แอร์ผนัง" }, { value: "Ceiling", label: "แอร์แขวน" },
  { value: "Concealed", label: "แอร์เปลือยฝังฝ้า" }, { value: "FourWay", label: "แอร์ 4 ทิศทาง" },
];
const ruleRows: Row[] = [
  { id: "commission", label: "อัตราค่าคอมมิชชั่น", rule: "commission" },
  { id: "warranty", label: "เงื่อนไขประกัน", rule: "warranty" },
  { id: "schedule", label: "กำหนดการบริการอีกครั้ง", rule: "schedule" },
];

const serviceLabel = (s: Service) =>
  `${acTypes.find((a) => a.value === s.acType)?.label} ${s.btuMin ? `${s.btuMin}-${s.btuMax ?? ""} BTU` : "ทุกขนาด BTU"}`;
const toNumber = (v: string) => (v === "" ? null : Number(v));
const send = <T,>(path: string, method: string, body?: unknown) =>
  authed<T>(`/catalog${path}`, { method, body: body ? JSON.stringify(body) : undefined });

export function ServicePricing() {
  const [data, setData] = useState<{ rules: Rule[]; services: Service[] }>({ rules: [], services: [] });
  const [editing, setEditing] = useState<Row | "new">();

  const load = () => send<typeof data>("/matrix", "GET").then(setData, (e: Error) => toast(e.message));
  useEffect(() => { load(); }, []);

  function cell(row: Row, type: string) {
    if (row.rule) {
      const r = data.rules.find((x) => x.tierType === type);
      if (row.rule === "commission")
        return r ? (r.commissionType === "Percent" ? `${r.commissionValue}%` : `฿${r.commissionValue}`) : "-";
      const months = row.rule === "warranty" ? r?.warrantyMonths : r?.serviceScheduleMonths;
      return months ? `${months} เดือน` : "-";
    }
    const tier = row.service?.tiers.find((t) => t.tierType === type);
    if (!tier) return "-";
    return tier.isCustomPrice ? "กำหนดเอง" : `฿${tier.price?.toLocaleString()}`;
  }

  const columns: Column<Row>[] = [
    { header: "ชนิด/ขนาด", cell: (r) => <span className={r.rule ? "text-red" : ""}>{r.label}</span> },
    ...tierTypes.map(([type, header]) => ({ header, cell: (r: Row) => cell(r, type) })),
  ];
  const rows: Row[] = [...data.services]
    .sort((a, b) => acTypes.findIndex((t) => t.value === a.acType) - acTypes.findIndex((t) => t.value === b.acType) || (a.btuMin ?? 0) - (b.btuMin ?? 0))
    .map((s) => ({ id: s.id, label: serviceLabel(s), service: s }));

  // ---- form fields: set half: true to put two on one row ----
  function fields(row?: Row): FormField[] {
    if (row?.rule)
      return tierTypes.flatMap(([type, label]) => {
        const r = data.rules.find((x) => x.tierType === type);
        if (!r) return [];
        if (row.rule !== "commission")
          return [{ name: type, label: `${label} (เดือน)`, type: "number", half: true,
            defaultValue: row.rule === "warranty" ? r.warrantyMonths : r.serviceScheduleMonths } as FormField];
        return [
          { name: type, label, type: "number", half: true, required: true, defaultValue: r.commissionValue },
          { name: `${type}Kind`, label: "หน่วย", half: true, defaultValue: r.commissionType,
            options: [{ value: "Percent", label: "%" }, { value: "Fixed", label: "บาท" }] },
        ] as FormField[];
      });

    const s = row?.service;
    return [
      { name: "acType", label: "ชนิด", required: true, options: acTypes, defaultValue: s?.acType },
      { name: "btuMin", label: "BTU เริ่มต้น", type: "number", half: true, defaultValue: s?.btuMin, placeholder: "เว้นว่าง = ทุกขนาด" },
      { name: "btuMax", label: "BTU สิ้นสุด", type: "number", half: true, defaultValue: s?.btuMax },
      ...tierTypes.map(([type, label]): FormField => ({
        name: type, label, type: "number", half: true,
        defaultValue: s?.tiers.find((t) => t.tierType === type)?.price,
        placeholder: type === "Repair" ? "เว้นว่าง = กำหนดเอง" : undefined,
      })),
    ];
  }

  async function saveRules(key: RuleKey, v: Record<string, string>) {
    for (const r of data.rules) {
      if (!(r.tierType in v)) continue;
      const next = { commissionType: r.commissionType, commissionValue: r.commissionValue,
        warrantyMonths: r.warrantyMonths, serviceScheduleMonths: r.serviceScheduleMonths };
      if (key === "commission") {
        next.commissionValue = Number(v[r.tierType]);
        next.commissionType = v[`${r.tierType}Kind`] as Commission;
      } else next[key === "warranty" ? "warrantyMonths" : "serviceScheduleMonths"] = toNumber(v[r.tierType]);
      await send(`/rules/${r.tierType}`, "PUT", next);
    }
    await load();
  }

  async function saveService(old: Service | undefined, v: Record<string, string>) {
    const btuMin = toNumber(v.btuMin), btuMax = toNumber(v.btuMax);
    const body = {
      code: old?.code ?? `${v.acType}-${btuMin ?? "ALL"}-${btuMax ?? "ALL"}`,
      name: old?.name ?? `${v.acType} ${btuMin ?? ""}-${btuMax ?? ""}`,
      acType: v.acType, btuMin, btuMax, isActive: old?.isActive ?? true,
    };
    const saved = await send<Service>(old ? `/services/${old.id}` : "/services", old ? "PUT" : "POST", body);
    try {
      for (const [type] of tierTypes) {
        const price = toNumber(v[type]);
        const tier = old?.tiers.find((t) => t.tierType === type);
        const custom = type === "Repair" && price === null;
        const path = `/services/${saved.id}/tiers/${type}`;
        if (price === null && !custom) {
          if (tier) await send(path, "DELETE");
        } else if (!tier || tier.price !== price || tier.isCustomPrice !== custom) {
          await send(path, "PUT", { price, isCustomPrice: custom });
        }
      }
      toast("บันทึกแล้ว");
    } catch (e) {
      // The service itself is saved, so close the form instead of creating it twice.
      toast(`บางราคาบันทึกไม่สำเร็จ: ${(e as Error).message}`);
    }
    await load();
  }

  const row = editing === "new" ? undefined : editing;

  return (
    <>
      <DataList columns={columns} rows={rows} pinned={ruleRows} rowKey={(r) => r.id} searchText={(r) => r.label}
        filter={{ label: "ชนิด", options: acTypes, match: (r, v) => r.service?.acType === v }}
        add={{ label: "สร้างรายการบริการ", onClick: () => setEditing("new") }}
        onEdit={setEditing} />
      {editing && (
        <FormModal title={row ? `แก้ไข ${row.label}` : "สร้างรายการบริการ"} fields={fields(row)}
          onClose={() => setEditing(undefined)}
          onDeactivate={row?.service ? async () => { await send(`/services/${row.service!.id}`, "DELETE"); await load(); } : undefined}
          onSubmit={(v) => (row?.rule ? saveRules(row.rule, v) : saveService(row?.service, v))} />
      )}
    </>
  );
}