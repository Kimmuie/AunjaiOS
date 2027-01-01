/* eslint-disable @next/next/no-img-element -- uploaded QR picture */
import { QrCode } from "lucide-react";
import { banks, type BusinessProfile } from "@/components/documents/shared";
import { Card } from "@/components/ui/Card";
import { SectionTitle } from "@/components/ui/SectionTitle";

/** The company account for the customer to pay into, from settings > documents. */
export function PaymentCard({ seller }: { seller: BusinessProfile }) {
  const bank = seller.bankCode ? banks[seller.bankCode] : null;
  return (
    <Card className="space-y-4">
      <SectionTitle icon={QrCode}>สแกนชำระเงินเข้าบัญชีบริษัท</SectionTitle>
      {seller.qrUrl && <img src={seller.qrUrl} alt="QR รับชำระเงิน" className="mx-auto w-full max-w-xs rounded-lg" />}
      {seller.accountNumber ? (
        <div className="text-center">
          {bank && <p className="text-lg font-bold">ธนาคาร{bank.name} ({seller.bankCode})</p>}
          <p className="font-bold tracking-wide">เลขที่: {seller.accountNumber}</p>
          {seller.accountName && <p className="text-sm text-muted">ชื่อบัญชี: {seller.accountName}</p>}
        </div>
      ) : !seller.qrUrl && <p className="text-center text-sm text-muted">ยังไม่ได้ตั้งค่าบัญชีธนาคาร</p>}
    </Card>
  );
}