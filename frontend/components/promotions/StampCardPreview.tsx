/* eslint-disable @next/next/no-img-element -- the card is copied as a picture */
"use client";

import { Award, Check, CreditCard } from "lucide-react";
import { useEffect, useState } from "react";
import { cardOf, logoOf, type BusinessProfile, type CustomerType } from "@/components/documents/shared";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { authed } from "@/lib/session";

type Props = {
  name: string; goal: number; discount: number; note: string; endDate: string;
  customer?: { code: string; name: string; address: string; phone: string; stamps: number; type: CustomerType }; // none = the form's sample
  action?: React.ReactNode; // shown beside the heading
  ref?: React.Ref<HTMLDivElement>; // the card, for copying it as a picture
  seller?: BusinessProfile; // pass it when the user may not read the settings (technicians)
};

// Positions are measured on the 1700 × 925 background picture.
const at = (x: number, y: number, width: number, height: number): React.CSSProperties => ({
  position: "absolute", left: `${x / 17}%`, top: `${y / 9.25}%`, width: `${width / 17}%`, height: `${height / 9.25}%`,
});
const px = (n: number) => `${n / 17}cqw`; // a size on the picture, scaled with the card

/** What the customer's stamp card looks like, filled in as the form is typed. */
export function StampCardPreview({ name, goal, discount, note, endDate, customer, action, ref, seller }: Props) {
  const [profiles, setProfiles] = useState<BusinessProfile[]>([]);
  useEffect(() => {
    if (seller) return;
    authed<BusinessProfile[]>("/settings/documents/profiles").then(setProfiles, () => {}); // the built-in picture still shows
  }, [seller]);

  const type = customer?.type ?? "Individual";
  const profile = seller ?? profiles.find((p) => p.customerType === type);
  const logo = profile && logoOf(profile);
  const picture = profile?.stampUrl; // covers the boxes; without one they stay plain yellow
  const expires = endDate ? new Date(`${endDate}T00:00`).toLocaleDateString("th-TH-u-ca-gregory", { dateStyle: "long" }).replace("ค.ศ. ", "") : "-";

  // Up to 10 stamps fit on one row, more use two.
  const perRow = Math.ceil(goal / (goal > 10 ? 2 : 1));
  const size = Math.min(110, Math.floor(1200 / perRow) - 14);

  return (
    <div className="space-y-4 rounded-xl border border-line p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle icon={CreditCard}>{customer ? "บัตรสะสม" : "ตัวอย่างบัตรสะสม"}</SectionTitle>
        {action}
      </div>
      <div ref={ref} className="@container relative aspect-[1700/925] w-full overflow-hidden font-sans leading-tight text-white">
        <img src={cardOf(profile, type)} alt="" className="absolute inset-0 size-full object-cover" />

        {logo && <img src={logo} alt="" style={at(50, 25, 200, 200)} className="object-contain" />}

        <p style={{ ...at(260, 45, 830, 65), fontSize: px(44) }} className="truncate text-center font-bold">
          บัตรสะสมแต้ม {profile?.name}
        </p>
        <p style={{ ...at(385, 123, 580, 90), fontSize: px(40) }} className="flex items-center justify-center font-bold text-navy">
          <span className="truncate">{name || "ชื่อโปรโมชั่น"}</span>
        </p>
        <p style={{ ...at(1310, 60, 346, 44), fontSize: px(30) }} className="text-center">รหัสสมาชิก</p>
        <p style={{ ...at(1310, 111, 346, 78), fontSize: px(36) }} className="flex items-center justify-center font-bold text-yellow">
          #{customer?.code ?? "CUS-00000"}
        </p>

        <div style={at(330, 275, 760, 192)} className="flex flex-col justify-center text-navy">
          <p style={{ fontSize: px(46) }} className="truncate font-bold">{customer?.name ?? "ชื่อลูกค้า"}</p>
          <p style={{ fontSize: px(32) }} className="truncate">{customer ? customer.address || "-" : "ที่อยู่"}</p>
          {customer?.phone !== "" && <p style={{ fontSize: px(32) }} className="truncate">เบอร์โทร: {customer?.phone || "-"}</p>}
        </div>

        <div style={{ ...at(60, 505, 1580, 220), gap: px(30) }} className="flex items-center justify-center">
          <div style={{ width: px(perRow * (size + 14)), gap: px(14) }} className="flex flex-wrap">
            {Array.from({ length: goal }, (_, i) => (
              <span key={i} style={{ width: px(size), height: px(size), borderRadius: px(16), fontSize: px(size * 0.4) }}
                className={`relative flex items-center justify-center overflow-hidden font-bold ${
                  !customer || i < customer.stamps ? `text-navy ${picture ? "" : "bg-yellow"}` : `text-white ${picture ? "" : "bg-white/20"}`}`}>
                {picture && <img src={picture} alt="" className={`absolute inset-0 size-full object-cover ${
                  !customer || i < customer.stamps ? "" : "opacity-40"}`} />}
                <span className="relative flex size-full items-center justify-center">
                  {i < (customer ? customer.stamps : goal - 1) ? <Check style={{ width: "55%", height: "55%" }} strokeWidth={3} /> : i + 1}
                </span>
              </span>
            ))}
          </div>
          <span style={{ width: px(picture ? 210 : 260), height: picture ? px(210) : undefined, padding: px(22), gap: px(8), borderRadius: px(16), fontSize: px(30) }}
            className={`relative flex flex-col items-center justify-center overflow-hidden text-center font-bold text-navy ${picture ? "" : "bg-yellow"}`}>
            {picture && <img src={picture} alt="" className="absolute inset-0 size-full object-cover" />}
            <Award style={{ width: px(52), height: px(52) }} className="relative" />
            <span className="relative">ลดสูงสุด {discount.toLocaleString("en-US")}.-</span>
          </span>
        </div>

        <div style={{ ...at(230, 750, 710, 100), fontSize: px(30) }} className="flex items-center">
          <p className="line-clamp-2 break-words">หมายเหตุ: {note || "-"}</p>
        </div>
        <div style={{ ...at(1160, 750, 450, 100), fontSize: px(30) }} className="flex flex-col justify-center">
          <p className="text-yellow">วันหมดอายุสิทธิ์</p>
          <p className="font-bold">{expires}</p>
        </div>
      </div>
    </div>
  );
}