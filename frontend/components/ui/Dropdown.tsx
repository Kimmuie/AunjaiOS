"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type Option = { value: string; label: string; extra?: React.ReactNode }; // extra = shown on the right

type Props = {
  options: Option[];
  title?: string; // shown in front of the chosen option, e.g. "ชนิด: ทั้งหมด"
  value?: string; // pass value + onChange to control it yourself...
  defaultValue?: string; // ...or only defaultValue + name inside a form
  onChange?: (value: string) => void;
  name?: string;
  className?: string;
  size?: "sm" | "md"; 
};

export function Dropdown({ options, title, value, defaultValue, onChange, name, className, size = "sm" }: Props) {
  const [open, setOpen] = useState(false);
  const [inner, setInner] = useState(defaultValue ?? options[0]?.value ?? "");
  const root = useRef<HTMLDivElement>(null);
  const current = value ?? inner;
  const selected = options.find((o) => o.value === current);

  // Close when clicking anywhere outside.
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function choose(next: string) {
    setInner(next);
    onChange?.(next);
    setOpen(false);
    root.current?.querySelector("button")?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape" && open) {
      e.preventDefault(); // close only the list, not a modal around it
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const items = [...(root.current?.querySelectorAll<HTMLButtonElement>("[role=option]") ?? [])];
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      items[Math.max(0, Math.min(items.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))]?.focus();
    }
  }

  return (
    <div ref={root} onKeyDown={onKeyDown} className={cn("relative text-sm font-normal text-navy", className)}
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      {name && <input type="hidden" name={name} value={current} />}
      <button type="button" onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-expanded={open}
          className={cn("flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-line bg-page px-3",
          size === "md" ? "py-2.5 text-base" : "py-2.5 text-sm")}>
        <span className="truncate">
          {title && <span className="text-muted">{title}: </span>}
          {selected?.label ?? "\u00a0"}
        </span>
        {selected?.extra && <span className="ml-auto shrink-0">{selected.extra}</span>}
        <ChevronDown size={16} className={cn("shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <ul role="listbox" aria-label={title}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 min-w-40 overflow-y-auto rounded-lg border border-line bg-white p-1 shadow-lg">
          {options.map((o) => (
            <li key={o.value}>
              <button type="button" role="option" aria-selected={o.value === current} onClick={() => choose(o.value)}
                className={cn("flex w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-left hover:bg-soft focus:bg-soft",
                  o.value === current && "font-bold")}>
                <span>{o.label}</span>
                <span className="flex shrink-0 items-center gap-2">
                  {o.extra}
                  {o.value === current && <Check size={14} />}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}