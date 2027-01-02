/* eslint-disable @next/next/no-img-element -- the logo is printed, so it must load right away */
import { MessageSquareText, Phone } from "lucide-react";
import { useState } from "react";
import type { Customer } from "@/components/customers/shared";
import { describe, type JobDetail } from "@/components/jobs/types";
import { banks, documentTitles, logoOf, noteColors, type BusinessProfile, type DocumentKind, type Note } from "./shared";

export const SHEET_WIDTH = 794; // A4 at 96 dpi: 794 x 1123 pixels

const money = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = { kind: DocumentKind; job: JobDetail; customer: Pick<Customer, "type" | "name" | "taxId" | "companyAddress" | "contactPhone">; seller: BusinessProfile; notes: Note[] };

/** public/kbank.jpg, public/scb.jpg and so on. The coloured box with the code shows when there is no picture. */
function BankLogo({ code, color }: { code: string; color: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <span style={{ background: color }} className="flex size-12 shrink-0 items-center justify-center rounded text-xs font-bold text-white">{code}</span>;
  return <img src={`/${code.toLowerCase()}.jpg`} alt={code} onError={() => setMissing(true)} className="size-12 shrink-0 rounded object-contain" />;
}

export function DocumentSheet({ kind, job, customer, seller, notes }: Props) {
  const company = customer.type === "Company";
  const companyAddress = company ? customer.companyAddress : null;
  const sameText = (a: string, b: string) => a.replace(/\s+/g, "") === b.replace(/\s+/g, "");
  const siteAddress = job.placeName && !(companyAddress && sameText(companyAddress, job.placeName)) ? job.placeName : null;
  const title = documentTitles[kind];
  const logo = logoOf(seller);
  const bank = seller.bankCode ? banks[seller.bankCode] : null;

  const rows = [
    ...job.items.map((i) => ({
      key: i.id,
      // A sold unit is listed by its brand and model; a service by what is done.
      label: i.itemType === "BuyInstall" && (i.brand || i.model)
        ? `แอร์ ${[i.brand, i.model && `รุ่น ${i.model}`].filter(Boolean).join(" ")} พร้อมติดตั้ง`
        : describe(i).replace(/ x \d+ เครื่อง$/, "") + (i.itemType === "BuyBack" ? ` ${[i.brand, i.model].filter(Boolean).join(" ")}` : ""),
      qty: i.qty as number | null, price: (i.itemType === "BuyBack" ? -1 : 1) * i.unitPrice, promo: false,
    })),
    ...job.adjustments.filter((a) => a.adjType === "ExtraCharge").map((a) => ({ key: a.id, label: a.description, qty: a.qty, price: a.unitPrice, promo: false })),
    // Promotions are lines of their own with a negative amount, and no quantity.
    ...(job.promotions ?? []).map((p, i) => ({ key: `promo${i}`, label: `ส่วนลดโปรโมชั่น (${p.name})`, qty: null, price: -p.amount, promo: true })),
  ];
  const sum = (type: "Discount" | "Deposit") => job.adjustments.filter((a) => a.adjType === type).reduce((s, a) => s + a.unitPrice * a.qty, 0);
  const subtotal = rows.reduce((s, r) => s + r.price * (r.qty ?? 1), 0);
  const discount = sum("Discount");
  const deposit = sum("Deposit");
  const beforeVat = subtotal - discount;
  const vat = Math.max(0, job.totalAmount - beforeVat); // the server owns the total

  const totals: [string, string][] = [
    ["ราคารวม (Sub Total)", money(subtotal)],
    ["ส่วนลด (Discount)", discount ? `- ${money(discount)}` : money(0)],
    ...(company ? [["ก่อนภาษี (Before VAT)", money(beforeVat)], ["ภาษี (VAT 7%)", money(vat)]] as [string, string][] : []),
    ["มัดจำแล้ว (Deposit)", deposit ? `- ${money(deposit)}` : money(0)],
  ];
  const blanks = Math.max(0, (kind === "Receipt" ? 9 : 10) - rows.length); // empty lines fill the page
  const address = (company && customer.companyAddress) || job.placeName;
  const cell = "border border-line px-3 py-2";

  return (
    <article style={{ width: SHEET_WIDTH }} className="flex min-h-280 flex-col border border-line bg-white p-12 text-[13px] text-muted print:border-0">
      <header className="flex items-center gap-5 border-b-2 border-navy pb-6">
        {logo && <img src={logo} alt="" className="size-24 shrink-0 object-contain" />}
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold text-navy">{seller.name || "(ยังไม่ได้ตั้งชื่อในหน้าตั้งค่า)"}</h1>
          {seller.address && <p className="max-w-xs whitespace-pre-line">{seller.address}</p>}
          <p className="flex flex-wrap items-center gap-x-4">
            {seller.taxId && <span>Tax ID: {seller.taxId}</span>}
            {seller.phone && <span className="flex items-center gap-1"><Phone size={13} />โทร : {seller.phone}</span>}
            {seller.lineId && <span className="flex items-center gap-1"><MessageSquareText size={13} />Line : {seller.lineId}</span>}
          </p>
        </div>
      </header>

      <div className="py-4 text-center text-navy">
        <h2 className="text-3xl">{title.thai}</h2>
        <p className="text-xs font-bold tracking-[0.3em]">{title.english}</p>
      </div>

      <div className="flex justify-between gap-4 rounded bg-line px-4 py-2.5">
        <p>วันที่: <b className="ml-2 text-sm">{new Date().toLocaleDateString("th-TH", { dateStyle: "long" })}</b></p>
        <p>เลขที่เอกสาร: <b className="ml-2 text-base text-navy">#{job.jobNumber ?? "Draft"}</b></p>
      </div>

      <div className="space-y-1 px-4 py-5 text-sm">
        <p>ลูกค้า (Customer): <b className="ml-2 text-navy">{customer.name}</b></p>
        {company && customer.taxId && <p>เลขประจำตัวผู้เสียภาษี: {customer.taxId}</p>}
        {companyAddress && <p>ที่อยู่บริษัท: {companyAddress}</p>}
        {customer.contactPhone && <p>โทร: {customer.contactPhone}</p>}
        {siteAddress && <p>{company && "ที่อยู่ติดตั้ง: "}{siteAddress}</p>}
      </div>

      <table className="w-full table-fixed border-collapse">
        <thead className="bg-navy text-white">
          <tr>
            <th className={`${cell} py-3`}>รายการ (Description)</th>
            <th className={`${cell} w-20`}>จำนวน</th>
            <th className={`${cell} w-28 text-right`}>ราคา/ชุด</th>
            <th className={`${cell} w-32 text-right`}>ราคา (บาท)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className={`break-inside-avoid ${r.promo ? "text-green-text" : ""}`}>
              <td className={cell}>{r.label}</td>
              <td className={`${cell} text-center font-bold`}>{r.qty}</td>
              <td className={`${cell} text-right`}>{r.qty !== null && money(r.price)}</td>
              <td className={`${cell} text-right font-bold`}>{money(r.price * (r.qty ?? 1))}</td>
            </tr>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <tr key={i} className="h-9"><td className={cell} /><td className={cell} /><td className={cell} /><td className={cell} /></tr>
          ))}
        </tbody>
      </table>

      <div className="flex break-inside-avoid border-x border-b border-line">
        <ul className="min-w-0 flex-1 space-y-1.5 p-4 font-bold">
          {notes.filter((n) => n.text.trim()).map((n, i) => (
            <li key={i} className={`wrap-break-word ${noteColors[n.color].text}`}>{n.text.startsWith("*") ? n.text : `* ${n.text}`}</li>
          ))}
        </ul>
        <dl className="w-80 shrink-0 border-l border-line">
          {totals.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3 border-b border-line bg-page px-4 py-1.5">
              <dt>{label}</dt><dd className="shrink-0 font-bold">{value}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between bg-navy px-4 py-2 font-bold text-white">
            <dt>ยอดชำระ (Net Total)</dt><dd className="text-lg text-yellow">{money(job.balanceDue)}</dd>
          </div>
        </dl>
      </div>

      {kind === "Receipt" && (
        <footer className="mt-10 flex break-inside-avoid items-end justify-between gap-8">
          {seller.accountNumber ? (
            <div className="flex items-center gap-3 rounded-lg border border-line p-3">
              {bank && <BankLogo key={seller.bankCode} code={seller.bankCode!} color={bank.color} />}
              <div>
                <p>โอนเงินผ่านธนาคาร ชื่อ {seller.accountName}</p>
                <p className="text-sm font-bold text-navy">{bank?.name} เลขที่บัญชี {seller.accountNumber}</p>
              </div>
            </div>
          ) : <span />}
          <p className="flex items-end gap-2 pr-8">ผู้รับเงิน<span className="inline-block w-52 border-b border-dotted border-muted" /></p>
        </footer>
      )}
    </article>
  );
}