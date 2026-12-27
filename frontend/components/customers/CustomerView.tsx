import { Modal } from "@/components/ui/Modal";
import { MapCard, typeLabel, type Customer } from "./shared";

const Info = ({ label, value }: { label: string; value: string | null }) => (
  <div>
    <dt className="text-xs text-muted/50">{label}</dt>
    <dd className="font-bold break-all ">{value || "-"}</dd>
  </div>
);

export function CustomerView({ customer: c, onClose }: { customer: Customer; onClose: () => void }) {
  return (
    <Modal title="ดูข้อมูลลูกค้า" subtitle={`#${c.code}`} showClose onClose={onClose}>
      <div className="max-h-[65dvh] space-y-4 overflow-y-auto p-6">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Info label="ชื่อ-นามสกุล" value={c.name} />
          <Info label="ประเภทลูกค้า" value={typeLabel[c.type]} />
          {c.type === "Company" && <><Info label="เลขกำกับภาษี" value={c.taxId} /><Info label="ที่อยู่บริษัท" value={c.companyAddress} /></>}
          <Info label="Line" value={c.lineId} />
          <Info label="Facebook" value={c.facebook} />
          <Info label="เบอร์โทรศัพท์" value={c.contactPhone} />
        </dl>
        {c.places.map((p) => (
          <div key={p.id} className="grid gap-3 rounded-xl border border-l-4 border-line border-l-yellow p-3 lg:grid-cols-2">
            <dl className="space-y-3">
              <Info label="สถานที่" value={p.placeName} />
              <Info label="Google Maps URL" value={p.googleMapsUrl}/>
            </dl>
            <MapCard address={p.placeName} url={p.googleMapsUrl ?? ""} />
          </div>
        ))}
      </div>
    </Modal>
  );
}