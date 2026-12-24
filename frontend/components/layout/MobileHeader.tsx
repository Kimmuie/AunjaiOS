import Link from "next/link";

export function MobileHeader({ title, subtitle, backHref }: { title: string; subtitle?: string; backHref?: string }) {
  return (
    <header className="sticky top-0 flex items-center gap-3 border-b border-line bg-page px-4 py-3">
      {backHref && <Link href={backHref} aria-label="ย้อนกลับ" className="text-xl">←</Link>}
      <div>
        <h1 className="text-lg font-bold">{title}</h1>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
    </header>
  );
}
