"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { RowList } from "@/components/ui/RowList";
import { TextField } from "@/components/ui/TextField";
import { authed } from "@/lib/session";
import { coordinates, mapsUrl, MapCard, typeLabel, type Customer } from "./shared";
import { confirmAlert, toast } from "@/components/ui/Alert";
import { Map } from "lucide-react";

// fromCompany = this row follows the company address until the user edits it.
type Row = { key: string; id?: string; address: string; url: string; fromCompany?: boolean };
type Props = { customer?: Customer; nextCode: string; onClose: () => void; onSaved: () => void };

const withAddress = (row: Row, address: string): Row => ({
  ...row, address,
  url: !row.url || row.url === mapsUrl(row.address) ? mapsUrl(address) : row.url, // keep a URL the user typed
});

export function CustomerModal({ customer: c, nextCode, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    name: c?.name ?? "", type: c?.type ?? ("Individual" as Customer["type"]), taxId: c?.taxId ?? "",
    companyAddress: c?.companyAddress ?? "", lineId: c?.lineId ?? "", facebook: c?.facebook ?? "", contactPhone: c?.contactPhone ?? "",
  });
  const [rows, setRows] = useState<Row[]>(() => c?.places.map((p) => ({
    key: p.id, id: p.id, address: p.placeName, url: p.googleMapsUrl ?? "", fromCompany: p.placeName === c.companyAddress,
  })) ?? []);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const field = (key: Exclude<keyof typeof form, "type">, label: string) => (
    <TextField label={label} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
  );

  function changeCompanyAddress(value: string) {
    set({ companyAddress: value });
    setRows((list) => {
      const linked = list.find((r) => r.fromCompany);
      if (!linked)
        return value ? [...list, { key: String(Math.random()), address: value, url: mapsUrl(value), fromCompany: true }] : list;
      if (!value && !linked.id) return list.filter((r) => r !== linked);
      return list.map((r) => (r === linked ? withAddress(r, value) : r));
    });
  }

  function changeType(type: Customer["type"]) {
    set(type === "Individual" ? { type, taxId: "", companyAddress: "" } : { type });
    if (type === "Individual") setRows((list) => list.filter((r) => r.id || !r.fromCompany));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const places = rows.map((r, i) => {
      const old = c?.places.find((p) => p.id === r.id);
      const at = coordinates(r.url);
      return { id: r.id, body: { placeName: r.address, googleMapsUrl: r.url || null, label: old?.label ?? null,
        lat: at?.lat ?? old?.lat ?? null, lng: at?.lng ?? old?.lng ?? null, isDefault: old?.isDefault ?? i === 0 } };
    });
    const send = (path: string, method: string, body?: unknown) =>
      authed<unknown>(`/customers${path}`, { method, body: body ? JSON.stringify(body) : undefined });
    const main = { ...form, notes: c?.notes ?? null };
    let saved = false;
    try {
      if (!c) await send("", "POST", { ...main, places: places.map((p) => p.body) });
      else {
        await send(`/${c.id}`, "PUT", main);
        saved = true;
        for (const p of places) await send(`/${c.id}/places${p.id ? `/${p.id}` : ""}`, p.id ? "PUT" : "POST", p.body);
        for (const old of c.places)
          if (!rows.some((r) => r.id === old.id)) await send(`/${c.id}/places/${old.id}`, "DELETE");
      }
      toast("บันทึกแล้ว");
      onSaved();
      onClose();
    } catch (err) {
      toast((err as Error).message);
      setBusy(false);
      // Part of the edit is stored: close, so saving again cannot create duplicate places.
      if (saved) { onSaved(); onClose(); }
    }
  }

  async function deactivate() {
  if (!c || !(await confirmAlert({ title: "ปิดใช้งานลูกค้านี้?", description: c.name, confirmText: "ปิดใช้งาน" }))) return;
  setBusy(true);
  try {
    await authed(`/customers/${c.id}`, { method: "DELETE" });
    toast("ปิดใช้งานแล้ว");
    onSaved();
    onClose();
  } catch (err) {
    toast((err as Error).message);
    setBusy(false);
  }
}

  return (
    <Modal title={c ? "แก้ไขข้อมูลลูกค้า" : "สร้างข้อมูลลูกค้า"} showClose subtitle={c ? `#${c.code}` : `#${nextCode} (Auto)`} onClose={onClose}>
      <form onSubmit={save}>
        <div className="max-h-[65dvh] space-y-4 overflow-y-auto p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="ชื่อ" required value={form.name} onChange={(e) => set({ name: e.target.value })} />
            <fieldset className="text-sm font-semibold text-muted">
              ประเภทลูกค้า
              <div className="mt-1 grid grid-cols-2 gap-2">
                {(["Individual", "Company"] as const).map((type) => (
                  <label key={type} className={`flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2.5 ${form.type === type ? "bg-navy text-white" : "bg-soft"}`}>
                    <input type="radio" name="type" checked={form.type === type} onChange={() => changeType(type)}/>
                    {typeLabel[type]}
                  </label>
                ))}
              </div>
            </fieldset>
            {form.type === "Company" && (
              <>
                {field("taxId", "เลขกำกับภาษี")}
                <TextField label="ที่อยู่บริษัท" value={form.companyAddress} onChange={(e) => changeCompanyAddress(e.target.value)} />
              </>
            )}
            {field("lineId", "Line")}
            {field("facebook", "Facebook")}
            <div className="sm:col-span-2">
              <TextField label="เบอร์โทรศัพท์ติดต่อ" type="tel" required value={form.contactPhone} onChange={(e) => set({ contactPhone: e.target.value })} />
            </div>
          </div>
          <RowList icon={Map} title="ข้อมูลสถานที่" rows={rows} onChange={setRows} create={(): Row => ({ key: String(Math.random()), address: "", url: "" })}>
            {(row, update) => (
              <div className="grid gap-3 lg:grid-cols-2">
                <div className="space-y-3">
                  <TextField label="สถานที่" required value={row.address}
                    onChange={(e) => update({ ...withAddress(row, e.target.value), fromCompany: false })} />
                  <TextField label="Google Maps URL" type="url" value={row.url} onChange={(e) => update({ url: e.target.value })} placeholder="เว้นว่าง = กรอกอัตโนมัติโดยระบบ" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-muted">แผนที่</h3>
                  <MapCard address={row.address} url={row.url ?? ""} />
                </div>
              </div>
            )}
          </RowList>
        </div>
        <footer className="flex justify-between border-t border-line px-6 py-4">
          <div className="flex gap-2">
            {/* <Button variant="secondary" onClick={onClose}>ยกเลิก</Button> */}
            {c && <Button variant="danger" disabled={busy} onClick={deactivate}>ปิดใช้งาน</Button>}
          </div>
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}