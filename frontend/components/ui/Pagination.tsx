import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Props = { page: number; pageSize: number; total: number; onChange: (page: number) => void };

/** 1 2 3 … 86: always the first and last page, plus the pages around the current one. */
function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1);
  if (page <= 2) return [1, 2, 3, "…", pages];
  if (page >= pages - 1) return [1, "…", pages - 2, pages - 1, pages];
  if (page === 3) return [1, 2, 3, 4, "…", pages];
  if (page === pages - 2) return [1, "…", page - 1, page, page + 1, pages];
  return [1, "…", page - 1, page, page + 1, "…", pages];
}

const box = "flex h-9 min-w-9 items-center justify-center rounded-md border px-2 enabled:cursor-pointer disabled:opacity-40";
const idle = "border-line bg-white enabled:hover:bg-soft";

export function Pagination({ page, pageSize, total, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted">
        แสดงข้อมูล <b className="text-navy">{from} - {to}</b> จากทั้งหมด <b className="text-navy">{total.toLocaleString()}</b> รายการ
      </p>
      <nav aria-label="เลือกหน้า" className="flex gap-2">
        <button type="button" aria-label="หน้าก่อนหน้า" className={cn(box, idle)} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft size={16} />
        </button>
        {pageList(page, pages).map((p, i) =>
          p === "…" ? (
            <span key={`gap${i}`} className="flex h-9 items-center px-1 text-muted">…</span>
          ) : (
            <button key={p} type="button" aria-current={p === page ? "page" : undefined} onClick={() => onChange(p)}
              className={cn(box, p === page ? "border-navy bg-navy font-bold text-white" : idle)}>
              {p}
            </button>
          ))}
        <button type="button" aria-label="หน้าถัดไป" className={cn(box, idle)} disabled={page >= pages} onClick={() => onChange(page + 1)}>
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  );
}
