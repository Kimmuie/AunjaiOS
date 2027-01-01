"use client";

import { NotepadText } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/components/ui/Alert";
import { Dropdown } from "@/components/ui/Dropdown";
import { RowList } from "@/components/ui/RowList";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { Choices } from "./Choices";
import { acTypes, costTitles, itemTypes, toOptions, type JobDetail } from "./types";

// The service and cost rows of a job. The office form and the team leader's edit page both use this,
// so the two always ask for the same things.

export type Item = { key: string; id?: string; saved?: { kind: string; acType: string; btu: string; price: number }; kind: string; acType: string; btu: string; qty: string; brand: string; model: string; price: string; note: string };
export type Cost = { key: string; id?: string; kind: keyof typeof costTitles; description: string; price: string; qty: string; note: string };
type Service = { acType: string; btuMin: number | null; btuMax: number | null; isActive: boolean; tiers: { tierType: string; price: number | null }[] };

const wallOnly = ["Special", "CoilHang", "MajorWash"];
const ownPrice = ["Repair", "BuyInstall", "BuyBack"]; // the price is typed, not taken from the catalog
const newKey = () => Math.random().toString(36).slice(2);

// A saved job turned back into what the form holds.
export const itemRows = (job: JobDetail): Item[] => job.items.map((i) => {
  const acType = i.acType ?? "Wall";
  const btu = i.btu?.toString() ?? "";
  return { key: i.id, id: i.id, saved: { kind: i.itemType, acType, btu, price: i.unitPrice }, kind: i.itemType, acType, btu,
    qty: String(i.qty), brand: i.brand ?? "", model: i.model ?? "", price: i.unitPrice ? String(i.unitPrice) : "", note: i.note ?? "" };
});
export const costRows = (job: JobDetail): Cost[] => job.adjustments.map((a) =>
  ({ key: a.id, id: a.id, kind: a.adjType, description: a.description, price: String(a.unitPrice), qty: String(a.qty), note: a.note ?? "" }));

/** The price rules of the form, from the price list in settings. */
export function usePricing() {
  const [services, setServices] = useState<Service[]>([]);
  useEffect(() => {
    authed<Service[]>("/jobs/price-list").then(setServices, (e: Error) => toast(e.message));
  }, []);

  function serviceOf(i: Item) {
    const btu = i.btu ? Number(i.btu) : null;
    return services.find((s) => s.isActive && s.acType === i.acType &&
      (s.btuMin === null || (btu !== null && btu >= s.btuMin)) && (s.btuMax === null || (btu !== null && btu <= s.btuMax)));
  }
  const catalogPrice = (i: Item) => serviceOf(i)?.tiers.find((t) => t.tierType === i.kind)?.price || null;
  // A saved row keeps its old price until its type or size changes (the server does the same).
  const savedPrice = (i: Item) => (i.saved && i.saved.kind === i.kind && i.saved.acType === i.acType && i.saved.btu === i.btu ? i.saved.price : null);
  // A size that is not in the settings is a typing mistake, not a reason to type a price.
  const badSize = (i: Item) => !ownPrice.includes(i.kind) && i.btu !== "" && services.length > 0 && savedPrice(i) === null && !serviceOf(i);
  // Ask for a price when the type has none of its own, or the settings have this size but no price for it.
  const needsPrice = (i: Item) => ownPrice.includes(i.kind) || (!badSize(i) && (i.btu !== "" || i.acType === "FourWay") && catalogPrice(i) === null);
  const priceOf = (i: Item) => (needsPrice(i) ? Number(i.price) : (savedPrice(i) ?? catalogPrice(i) ?? 0));

  return { badSize, needsPrice, priceOf };
}

type Pricing = ReturnType<typeof usePricing>;

/** What PUT /jobs/{id}/work expects. */
export const workBody = (items: Item[], costs: Cost[], { needsPrice }: Pricing) => ({
  items: items.map((i) => ({ id: i.id, itemType: i.kind, acType: i.kind === "BuyBack" ? null : i.acType, btu: Number(i.btu) || null,
    qty: Number(i.qty), brand: i.brand, model: i.model, note: i.note, unitPrice: needsPrice(i) && i.price ? Number(i.price) : null })),
  extraCharges: costs.map((c) => ({ id: c.id, type: c.kind, description: c.kind === "Deposit" ? costTitles.Deposit : c.description,
    unitPrice: Number(c.price), qty: c.kind === "ExtraCharge" ? Number(c.qty) : 1, note: c.note })),
});

type Props = {
  items: Item[]; onItems: (rows: Item[]) => void;
  costs: Cost[]; onCosts: (rows: Cost[]) => void;
  pricing: Pricing;
  extraOnly?: boolean; // a team leader only adds extra charges; deposits and discounts are the office's
};

export function WorkRows({ items, onItems, costs, onCosts, pricing: { badSize, needsPrice }, extraOnly }: Props) {
  const [itemKind, setItemKind] = useState("Normal");
  const [costKind, setCostKind] = useState<Cost["kind"]>("Deposit");

  return (
    <>
      <RowList title="รายละเอียดงานบริการ" icon={NotepadText} rows={items} onChange={onItems}
        header={<Choices options={toOptions(itemTypes)} value={itemKind} onChange={setItemKind} />}
        rowTitle={(row) => itemTypes[row.kind]}
        create={(): Item => ({ key: newKey(), kind: itemKind, acType: "Wall", btu: "", qty: "1", brand: "", model: "", price: "", note: "" })}>
        {(row, update) => {
          const field = (key: "btu" | "qty" | "brand" | "model" | "price" | "note", label: string, number = false, required = false) => (
            <TextField label={label} type={number ? "number" : "text"} min={number ? (key === "price" ? 0 : 1) : undefined}
              required={required} error={key === "btu" && badSize(row) ? "ไม่มีขนาด BTU นี้ในการตั้งค่า" : undefined}
              value={row[key]} onChange={(e) => update({ [key]: e.target.value })} />
          );
          const four = row.kind === "Repair" || row.kind === "BuyBack";
          return (
            <div className="space-y-3">
              <div className={`grid gap-3 ${four ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
                {row.kind !== "BuyBack" && <>
                  <div className="text-sm font-semibold text-muted">ประเภทแอร์
                    <Dropdown size="md" className="mt-1" value={row.acType} onChange={(acType) => update({ acType })}
                      options={wallOnly.includes(row.kind) ? [{ value: "Wall", label: acTypes.Wall }] : toOptions(acTypes)} />
                  </div>
                  {field("btu", "ขนาด BTU", true, row.acType !== "FourWay")}
                </>}
                {row.kind === "BuyBack" && <>{field("brand", "ยี่ห้อ (Brand)")}{field("model", "รุ่น (Model)")}</>}
                {field("qty", "จำนวน (เครื่อง)", true, true)}
                {row.kind === "BuyInstall" && <>{field("brand", "ยี่ห้อ (Brand)")}{field("model", "รุ่น (Model)")}</>}
                {needsPrice(row) && field("price", "ราคา/เครื่อง", true, ownPrice.includes(row.kind))}
              </div>
              {field("note", "หมายเหตุ")}
            </div>
          );
        }}
      </RowList>

      <RowList title={extraOnly ? costTitles.ExtraCharge : "รายละเอียดค่าใช้จ่าย"} icon={NotepadText} rows={costs} onChange={onCosts}
        header={extraOnly ? undefined : <Choices className="grid-cols-1 sm:grid-cols-3" options={toOptions(costTitles)} value={costKind} onChange={(v) => setCostKind(v as Cost["kind"])} />}
        rowTitle={(row) => costTitles[row.kind]}
        create={(): Cost => ({ key: newKey(), kind: extraOnly ? "ExtraCharge" : costKind, description: "", price: "", qty: "1", note: "" })}>
        {(row, update) => {
          const field = (key: "description" | "price" | "qty" | "note", label: string, number = false) => (
            <TextField label={label} type={number ? "number" : "text"} min={key === "qty" ? 1 : number ? 0 : undefined}
              required={key !== "note"} value={row[key]} onChange={(e) => update({ [key]: e.target.value })} />
          );
          return (
            <div className="space-y-3">
              <div className={`grid gap-3 ${row.kind === "ExtraCharge" ? "sm:grid-cols-3" : row.kind === "Discount" ? "sm:grid-cols-2" : ""}`}>
                {row.kind !== "Deposit" && field("description", "รายละเอียด")}
                {field("price", row.kind === "ExtraCharge" ? "ราคา/หน่วย" : "ราคา", true)}
                {row.kind === "ExtraCharge" && field("qty", "จำนวน", true)}
              </div>
              {row.kind === "ExtraCharge" && field("note", "หมายเหตุ")}
            </div>
          );
        }}
      </RowList>
    </>
  );
}