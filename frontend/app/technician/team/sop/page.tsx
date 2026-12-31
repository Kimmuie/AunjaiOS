import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";

const steps = [
  "ล้างทำความสะอาดแอร์ คอยล์เย็น พัดลมโพรงกระรอก",
  "ถอดล้างทำความสะอาดฟิลคอยล์ด้วยปั๊มน้ำแรงดันสูง",
  "ดูดและเป่า ทำความสะอาดในท่อน้ำทิ้งด้วย ไม่ให้ท่ออุดตัน",
  "ล้างทำความสะอาดแผ่นกรองอากาศ และพ่นน้ำยาฆ่าเชื้อ",
  "ตรวจเช็คจุดต่อสายไฟภายในระบบและยึดสกรูสายไฟ",
  "ตรวจเช็ครอบความเร็วของพัดลมให้ปกติ",
  "ตรวจเช็คสปีดและ เทอร์โบรูม คอยล์ร้อน",
  "ทำความสะอาดแผงครีบคอนเดนซิ่งด้วยปั๊มน้ำแรงดันสูง",
  "ตรวจวัดความดันของมอเตอร์ระบบความร้อน",
  "ตรวจวัดความดันของระบบน้ำยาและคอมเพรสเซอร์",
  "ตรวจเช็คการทำงานของไทม์เมอร์และอุปกรณ์สตาร์ท",
];

export default function SopPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header className="hidden items-center gap-3 md:flex">
        <div>
          <h1 className="text-lg font-bold">Standard Operating Procedure</h1>
          <p className="text-sm text-muted">มาตรฐานงานบริการ {steps.length} ขั้นตอน</p>
        </div>
      </header>
      <Card className="rounded-2xl px-4 py-1">
        <ol className="divide-y divide-line">
          {steps.map((step, i) => (
            <li key={step} className="flex items-start gap-3 py-4">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-yellow text-xs font-bold text-navy">{i + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
