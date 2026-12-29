"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Option } from "@/components/ui/Dropdown";
import { cn } from "@/lib/cn";

type Props = { label: string; options: Option[]; selected: string[]; onChange: (selected: string[]) => void };

/** A dropdown that keeps several choices, shown as one comma separated line. */
export function MultiDropdown({ label, options, selected, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const text = options.filter((o) => selected.includes(o.value)).map((o) => o.label).join(", ");

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div ref={root} className="relative text-navy"
      onKeyDown={(e) => { if (e.key === "Escape" && open) { e.preventDefault(); setOpen(false); } }}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={label}
        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-line bg-page px-3 py-2.5 text-base font-normal">
        <span className={cn("truncate", !text && "text-muted")}>{text || "เลือกประเภทบริการ"}</span>
        <ChevronDown size={16} className={cn("shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-line bg-white p-1 text-sm font-normal shadow-lg">
          {options.map((o) => (
            <li key={o.value}>
              <label className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 hover:bg-soft">
                <input type="checkbox" checked={selected.includes(o.value)}
                  onChange={() => onChange(selected.includes(o.value) ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
                  className="size-4 shrink-0 cursor-pointer appearance-none rounded border border-line checked:bg-yellow" />
                {o.label}
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
