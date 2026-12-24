import { MobileHeader } from "@/components/layout/MobileHeader";
import { Card } from "@/components/ui/Card";

export default function TechnicianJobsPage() {
  return (
    <div className="mx-auto max-w-md">
      <MobileHeader title="Aunjai Tech" subtitle="รายการงานบริการ" />
      <main className="p-4"><Card className="text-muted">ยังไม่มีรายการงาน</Card></main>
    </div>
  );
}
