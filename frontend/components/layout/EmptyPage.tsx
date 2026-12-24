import { Card } from "@/components/ui/Card";

export function EmptyPage({ title }: { title: string }) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      <Card className="text-muted">หน้านี้ยังไม่ได้พัฒนา</Card>
    </>
  );
}
