"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, NotepadText, Receipt, CircleUserRound, Tag } from "lucide-react";
import { MapCard, mapsUrl, typeLabel, type Customer } from "@/components/customers/shared";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { Picker } from "@/components/ui/Picker";
import { RowList } from "@/components/ui/RowList";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { Choices } from "./Choices";
import { acTypes, baht, describe, itemTypes, statuses, today, toOptions, type JobDetail } from "./types";
import { SectionTitle } from "@/components/ui/SectionTitle";

type Item = { key: string; id?: string; saved?: { kind: string; acType: string; btu: string; price: number }; kind: string; acType: string; btu: string; qty: string; brand: string; model: string; price: string; note: string };
type Cost = { key: string; id?: string; kind: string; description: string; price: string; qty: string; note: string };
type Service = { acType: string; btuMin: number | null; btuMax: number | null; isActive: boolean; tiers: { tierType: string; price: number | null }[] };

const costTypes: Record<string, string> = { Deposit: "เก็บค่ามัดจำ", Discount: "ส่วนลด", ExtraCharge: "ค่าใช้จ่ายเพิ่มเติม" };
const VAT_RATE = 0.07; // companies only; the server does the same calculation
const wallOnly = ["Special", "CoilHang", "MajorWash"];
const ownPrice = ["Repair", "BuyInstall", "BuyBack"]; // the price is typed, not taken from the catalog
const blank = { name: "", type: "Individual" as Customer["type"], taxId: "", companyAddress: "", lineId: "", facebook: "", contactPhone: "", address: "" };

const newKey = () => Math.random().toString(36).slice(2);
const send = <T,>(path: string, method: string, body: unknown) => authed<T>(path, { method, body: JSON.stringify(body) });

// A saved job turned back into what the form holds.
const itemRows = (job: JobDetail): Item[] => job.items.map((i) => {
  const acType = i.acType ?? "Wall";
  const btu = i.btu?.toString() ?? "";
  return { key: i.id, id: i.id, saved: { kind: i.itemType, acType, btu, price: i.unitPrice }, kind: i.itemType, acType, btu,
    qty: String(i.qty), brand: i.brand ?? "", model: i.model ?? "", price: i.unitPrice ? String(i.unitPrice) : "", note: i.note ?? "" };
});
const costRows = (job: JobDetail): Cost[] => job.adjustments.map((a) =>
  ({ key: a.id, id: a.id, kind: a.adjType, description: a.description, price: String(a.unitPrice), qty: String(a.qty), note: a.note ?? "" }));

type Props = {
  job?: JobDetail; // given = edit this job, missing = create a new one
  customers: Customer[];
  teams: { id: string; teamName: string }[];
  onClose: () => void;
  onSaved: () => void;
};

export function CreateJobModal({ job, customers, teams, onClose, onSaved }: Props) {
  function fromCustomer(id: string) {
    const [customerId, placeId] = id.split("|");
    const c = customers.find((x) => x.id === customerId)!;
    const p = c.places.find((x) => x.id === placeId);
    return { c, p, values: { name: c.name, type: c.type, taxId: c.taxId ?? "", companyAddress: c.companyAddress ?? "",
      lineId: c.lineId ?? "", facebook: c.facebook ?? "", contactPhone: c.contactPhone, address: p?.placeName ?? "" } };
  }

  // The customer and place this job already has.
  const [start] = useState(() => {
    if (!job) return { picked: [] as string[], who: blank, url: "" };
    const id = `${job.customerId}|${job.placeId}`;
    const { p, values } = fromCustomer(id);
    return { picked: [id], who: values, url: p?.googleMapsUrl ?? "" };
  });
  const [picked, setPicked] = useState(start.picked); // "customerId|placeId"
  const [who, setWho] = useState(start.who);
  const [url, setUrl] = useState(start.url);
  const [itemKind, setItemKind] = useState("Normal");
  const [items, setItems] = useState<Item[]>(() => (job ? itemRows(job) : []));
  const [costKind, setCostKind] = useState("Deposit");
  const [costs, setCosts] = useState<Cost[]>(() => (job ? costRows(job) : []));
  const [when, setWhen] = useState(() => ({ date: job?.scheduledDate ?? today(), timeSlot: job?.timeSlot ?? "",
    teamId: job?.teamId ?? "", status: (job?.status ?? "Pending") as string }));
  const [number, setNumber] = useState("");
  const [services, setServices] = useState<Service[]>([]);
  const [busy, setBusy] = useState(false);
  const made = useRef<{ customerId?: string; placeId?: string; jobId?: string }>({ jobId: job?.id }); // reused if a save is retried
  const finalized = job?.draftStatus === "Finalized"; // cannot go back to draft

  useEffect(() => {
    authed<{ services: Service[] }>("/catalog/matrix").then((m) => setServices(m.services), (e: Error) => toast(e.message));
  }, []);

  // Shows the number this job would get. A draft does not reserve it.
  useEffect(() => {
    if (job || !when.date) return;
    authed<{ jobNumber: string }>(`/jobs/next-number?date=${when.date}`).then((r) => setNumber(r.jobNumber), (e: Error) => toast(e.message));
  }, [job, when.date]);

  const set = (patch: Partial<typeof blank>) => {
    made.current.customerId = undefined;
    setWho((w) => ({ ...w, ...patch }));
  };
  const text = (key: keyof typeof blank, label: string, required = false) => (
    <TextField label={label} required={required} value={who[key]} onChange={(e) => set({ [key]: e.target.value })} />
  );

  // A URL the user typed is kept; an automatic one follows the address.
  const withAddress = (address: string) => {
    if (!url || url === mapsUrl(who.address)) setUrl(mapsUrl(address));
    return address;
  };

  // The company address fills สถานที่ until the user types something else there.
  const changeCompanyAddress = (companyAddress: string) =>
    set(!who.address || who.address === who.companyAddress ? { companyAddress, address: withAddress(companyAddress) } : { companyAddress });

  function pick(ids: string[]) {
    setPicked(ids);
    const { p, values } = fromCustomer(ids[0]);
    made.current.customerId = undefined;
    setWho(values);
    setUrl(p?.googleMapsUrl ?? "");
  }

  // Returns the customer and place to book: the old ones if unchanged, otherwise new ones.
  async function customerIds() {
    const old = picked[0] ? fromCustomer(picked[0]) : null;
    const same = old?.p && (Object.keys(blank) as (keyof typeof blank)[]).every((k) => old.values[k] === who[k]);
    const sameSpot = old?.p && old.p.placeName === who.address && (old.p.googleMapsUrl ?? "") === url;
    const place = { placeName: who.address, googleMapsUrl: url || null, label: old?.p?.label ?? null,
      lat: sameSpot ? old.p!.lat : null, lng: sameSpot ? old.p!.lng : null, isDefault: old?.p?.isDefault ?? true };

    if (same) {
      // Only the map link changed: update it on the old place.
      if (!sameSpot) await send(`/customers/${old.c.id}/places/${old.p!.id}`, "PUT", place);
      return { customerId: old.c.id, placeId: old.p!.id };
    }
    if (!made.current.customerId) {
      const { address, ...main } = who;
      const c = await send<Customer>("/customers", "POST", { ...main, notes: null, places: [{ ...place, placeName: address, isDefault: true }] });
      made.current.customerId = c.id;
      made.current.placeId = c.places[0].id;
    }
    return { customerId: made.current.customerId, placeId: made.current.placeId! };
  }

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

  const lines = [
    ...items.map((i) => ({ key: i.key,
      label: describe({ itemType: i.kind, acType: i.kind === "BuyBack" ? null : i.acType, btu: Number(i.btu) || null, qty: Number(i.qty) }),
      amount: (i.kind === "BuyBack" ? -1 : 1) * priceOf(i) * Number(i.qty) })),
    ...costs.filter((c) => c.kind !== "Deposit").map((c) => ({ key: c.key, label: `[${costTypes[c.kind]}] ${c.description}`,
      amount: c.kind === "Discount" ? -Number(c.price) : Number(c.price) * Number(c.qty) })),
  ];
  // The server owns the promotion rules, so it is asked what this form would get.
  const [promos, setPromos] = useState<{ name: string; amount: number }[]>([]);
  const ask = JSON.stringify({
    phone: who.contactPhone, date: when.date, jobId: job?.id ?? null,
    items: items.map((i) => ({ type: i.kind, qty: Number(i.qty), unitPrice: priceOf(i) })).filter((i) => i.qty >= 1 && i.qty <= 100),
    otherCharges: lines.slice(items.length).reduce((sum, l) => sum + l.amount, 0),
  });
  useEffect(() => {
    if (!when.date) return;
    let old = false; // a slow reply must not replace a newer one
    const wait = setTimeout(() => authed<{ name: string; amount: number }[]>("/promotions/preview", { method: "POST", body: ask })
      .then((p) => !old && setPromos(p), () => !old && setPromos([])), 400);
    return () => { old = true; clearTimeout(wait); };
  }, [ask, when.date]);
  const promoLines = promos.map((p, i) => ({ key: `promo${i}`, label: `ส่วนลดโปรโมชั่น (${p.name})`, amount: -p.amount }));

  const subtotal = [...lines, ...promoLines].reduce((sum, l) => sum + l.amount, 0);
  const vat = who.type === "Company" && subtotal > 0 ? Math.round(subtotal * VAT_RATE * 100) / 100 : 0;
  const deposits = costs.filter((c) => c.kind === "Deposit").map((c) => ({ key: c.key, label: `[${costTypes.Deposit}]`, amount: -Number(c.price) }));
  const total = deposits.reduce((sum, d) => sum + d.amount, subtotal + vat);
  // Order on screen: services and charges, then VAT, then what was already paid.
  const shownLines = [...lines, ...(vat > 0 ? [{ key: "vat", label: "ภาษีมูลค่าเพิ่ม (VAT 7%)", amount: vat }] : []), ...deposits, ...promoLines];

  // A half-finished save already created a draft, so the list must reload.
  function close() {
    if (made.current.jobId) onSaved();
    onClose();
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const finalize = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") !== "draft";
    if (finalize && !when.timeSlot.trim()) return toast("กรุณากรอกช่วงเวลาเข้าบริการ");
    if (!when.date) return toast("กรุณาเลือกวันที่นัดหมาย");
    if (items.some(badSize)) return toast("ขนาด BTU ไม่ถูกต้อง กรุณาตรวจสอบรายการงานบริการ");
    if (finalize && items.length === 0) return toast("กรุณาเพิ่มรายการงานบริการ");
    if (finalize && !when.teamId) return toast("กรุณาเลือกทีมช่าง");
    // The server refuses to complete a job that has an unpriced item, so say it before anything is saved.
    if (finalize && when.status === "Completed" && items.some((i) => priceOf(i) === 0)) return toast("มีรายการที่ยังไม่มีราคา จึงยังเสร็จสิ้นไม่ได้");
    setBusy(true);
    try {
      const ids = await customerIds();
      const booking = { ...ids, teamId: when.teamId || null, scheduledDate: when.date, timeSlot: when.timeSlot };
      // Saved as a draft first, so a job never gets a number without its items.
      if (!made.current.jobId) made.current.jobId = (await send<{ id: string }>("/jobs", "POST", { ...booking, finalize: false })).id;
      const path = `/jobs/${made.current.jobId}`;
      await send(`${path}/work`, "PUT", {
        items: items.map((i) => ({ id: i.id, itemType: i.kind, acType: i.kind === "BuyBack" ? null : i.acType, btu: Number(i.btu) || null,
          qty: Number(i.qty), brand: i.brand, model: i.model, note: i.note, unitPrice: needsPrice(i) && i.price ? Number(i.price) : null })),
        extraCharges: costs.map((c) => ({ id: c.id, type: c.kind, description: c.kind === "Deposit" ? costTypes.Deposit : c.description,
          unitPrice: Number(c.price), qty: c.kind === "ExtraCharge" ? Number(c.qty) : 1, note: c.note })),
      });
      await send(path, "PUT", { ...booking, finalize });
      if (finalize && when.status !== (job?.status ?? "Pending")) await send(`${path}/status`, "PUT", { status: when.status });
      toast(!finalize ? "บันทึกร่างแล้ว" : job ? "บันทึกการแก้ไขแล้ว" : "สร้างใบงานแล้ว");
      onSaved();
      onClose();
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
    }
  }

  async function deactivate() {
    if (!job || !(await confirmAlert({ title: "ปิดใช้งานใบงานนี้?", description: `#${job.jobNumber ?? "Draft"} ${job.customerName}`, confirmText: "ปิดใช้งาน" }))) return;
    setBusy(true);
    try {
      await authed(`/jobs/${job.id}`, { method: "DELETE" });
      toast("ปิดใช้งานแล้ว");
      onSaved();
      onClose();
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={job ? "แก้ไขใบงานบริการ" : "เปิดใบงานบริการใหม่"} showClose onClose={close}
      subtitle={job ? `#${job.jobNumber ?? "Draft"}` : `#${number || "…"} (Auto)`}>
      {/* Enter in a text box must not save the form by accident */}
      <form onSubmit={save} onKeyDown={(e) => e.key === "Enter" && e.target instanceof HTMLInputElement && e.preventDefault()}>
        <div className="max-h-[65dvh] space-y-5 overflow-y-auto p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionTitle icon={CircleUserRound}>ข้อมูลลูกค้าและสถานที่หน้างาน</SectionTitle>
            <Picker trigger="ดึงประวัติลูกค้าเก่า" placeholder="ค้นหาลูกค้า" selected={picked} onChange={pick}
              options={customers.flatMap((c) => c.places.map((p) => ({
                value: `${c.id}|${p.id}`,
                label: c.name,
                detail: [typeLabel[c.type], `โทร: ${c.contactPhone}`, c.lineId && `LINE: ${c.lineId}`,
                  c.facebook && `FB: ${c.facebook}`, `ที่อยู่ติดตั้ง: ${p.placeName}`].filter((line): line is string => !!line),
              })))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("name", "ชื่อ", true)}
            <fieldset className="text-sm font-semibold text-muted">
              ประเภทลูกค้า
              <div className="mt-1">
                <Choices className="grid-cols-2" options={toOptions(typeLabel)} value={who.type}
                  onChange={(v) => set(v === "Company" ? { type: "Company" } : { type: "Individual", taxId: "", companyAddress: "" })} />
              </div>
            </fieldset>
            {who.type === "Company" && <>
              {text("taxId", "เลขกำกับภาษี")}
              <TextField label="ที่อยู่บริษัท" value={who.companyAddress} onChange={(e) => changeCompanyAddress(e.target.value)} />
            </>}
            {text("lineId", "Line")}
            {text("facebook", "Facebook")}
            <div className="sm:col-span-2">
              <TextField label="เบอร์โทรศัพท์ติดต่อ" type="tel" required value={who.contactPhone} onChange={(e) => set({ contactPhone: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="space-y-3">
              <TextField label="สถานที่" required value={who.address} onChange={(e) => set({ address: withAddress(e.target.value) })} />
              <TextField label="Google Maps URL" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="เว้นว่าง = กรอกอัตโนมัติโดยระบบ" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-muted">แผนที่</h3>
              <MapCard address={who.address} url={url} />
            </div>
          </div>

          <RowList title="รายละเอียดงานบริการ" icon={NotepadText} rows={items} onChange={setItems}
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

          <RowList title="รายละเอียดค่าใช้จ่าย" icon={NotepadText} rows={costs} onChange={setCosts}
            header={<Choices className="grid-cols-1 sm:grid-cols-3" options={toOptions(costTypes)} value={costKind} onChange={setCostKind} />}
            rowTitle={(row) => costTypes[row.kind]}
            create={(): Cost => ({ key: newKey(), kind: costKind, description: "", price: "", qty: "1", note: "" })}>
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

          <SectionTitle icon={Calendar}>กำหนดการนัดหมายและมอบหมายทีมช่าง</SectionTitle>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="วันที่นัดหมาย" type="date" required value={when.date} onChange={(e) => setWhen({ ...when, date: e.target.value })} />
            <TextField label="ช่วงเวลาเข้าบริการ" required maxLength={200} placeholder="เช่น 10:00"
              value={when.timeSlot} onChange={(e) => setWhen({ ...when, timeSlot: e.target.value })} />
            <div className="text-sm font-semibold text-muted">ทีมช่างผู้รับผิดชอบ <span className="text-red-text">*</span>
              <Dropdown size="md" className="mt-1" value={when.teamId} onChange={(teamId) => setWhen({ ...when, teamId })}
                options={[{ value: "", label: "เลือกทีม" }, ...teams.map((t) => ({ value: t.id, label: t.teamName }))]} />
            </div>
            <div className="text-sm font-semibold text-muted">สถานะงาน <span className="text-red-text">*</span>
              <Dropdown size="md" className="mt-1" value={when.status} onChange={(status) => setWhen({ ...when, status })}
                options={Object.entries(statuses).map(([value, s]) => ({ value, label: s.label }))} />
            </div>
          </div>

          <section className="space-y-2 rounded-xl border border-line p-4 text-sm">
            <div className="border-b border-line pb-2"><SectionTitle icon={Receipt}>สรุปประมาณการค่าบริการ</SectionTitle></div>
            {shownLines.length === 0 && <p className="py-4 text-center text-muted">ยังไม่มีรายการค่าบริการ</p>}
            {shownLines.map((l) => (
              <p key={l.key} className={`flex justify-between gap-3 ${l.key.startsWith("promo") ? "font-bold text-green-text" : ""}`}>
                <span className="flex min-w-0 items-center gap-1.5">{l.key.startsWith("promo") && <Tag size={14} strokeWidth={3} className="shrink-0" />}<span className="truncate">{l.label}</span></span>
                <span className="font-semibold">{l.amount === 0 ? "รอกำหนดราคา" : baht(l.amount)}</span>
              </p>
            ))}
            <div className="flex items-center justify-between gap-3 border-t border-line pt-3 text-lg font-bold">
              <p>ยอดรวมสุทธิโดยประมาณ<br />(Total Estimate)</p>
              <p className="text-2xl">{baht(total)}</p>
            </div>
          </section>
        </div>
        <footer className="flex flex-wrap justify-between gap-2 border-t border-line px-6 py-4">
          <div className="flex gap-2">
            {/* <Button variant="secondary" onClick={close}>ยกเลิก</Button> */}
            {job && <Button variant="danger" disabled={busy} onClick={deactivate}>ปิดใช้งาน</Button>}
          </div>
          <div className="flex gap-2">
            {!finalized && <Button type="submit" variant="secondary" value="draft" formNoValidate disabled={busy}>บันทึกร่าง</Button>}
            <Button type="submit" disabled={busy}>บันทึก</Button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}