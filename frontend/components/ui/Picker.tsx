"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { searchRank } from "@/lib/searchRank";

type Props = {
  trigger: React.ReactNode; // what is on the button
  // detail = small lines under the label. code = another main text, ranked as high as the label.
  options: { value: string; label: string; code?: string; detail?: string[] }[];
  selected: string[];
  onChange: (selected: string[]) => void;
  multiple?: boolean; // false = pick one and close
  visible?: number; // rows shown before the list scrolls
  limit?: number; // most rows drawn at once; long lists are reached by searching
  placeholder?: string;
  emptyText?: string;
};

/** Small searchable list that floats under its button. */
export function Picker({ trigger, options, selected, onChange, multiple = false, visible = 6, limit,
  placeholder = "ค้นหา", emptyText = "ไม่พบรายการ" }: Props) {
  const id = useId();
  const button = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rank = (o: Props["options"][number]) => searchRank(search, o.label, o.code);
  const found = options
    .filter((o) => [o.label, o.code, ...(o.detail ?? [])].join(" ").toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => rank(a) - rank(b)); // matching names first, then matches in the other lines

  // Place the panel under the button, or above it when there is no room below.
  useEffect(() => {
    if (!open || !button.current || !panel.current) return;
    const at = button.current.getBoundingClientRect();
    const box = panel.current;
    const below = at.bottom + 6;
    box.style.top = `${below + box.offsetHeight > innerHeight ? Math.max(8, at.top - box.offsetHeight - 6) : below}px`;
    box.style.left = `${Math.max(8, at.right - box.offsetWidth)}px`;

    // It does not follow the page, so close it when something outside scrolls.
    const close = (e: Event) => !box.contains(e.target as Node) && box.hidePopover();
    addEventListener("scroll", close, true);
    return () => removeEventListener("scroll", close, true);
  }, [open, found.length]);

  function pick(value: string) {
    if (!multiple) {
      onChange([value]);
      panel.current?.hidePopover();
    } else onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  }

  return (
    <>
      <span ref={button} className="inline-block">
        <Button popoverTarget={id} className="flex items-center gap-1">{trigger}</Button>
      </span>
      {/* popover: floats above everything (even a modal) and closes on outside click or Esc */}
      <div ref={panel} id={id} popover="auto" onToggle={(e) => { setOpen(e.newState === "open"); setSearch(""); }}
        className="inset-auto m-0 w-72 rounded-2xl border border-line bg-white p-3 text-navy shadow-xl">
        <label className="flex items-center gap-2 rounded-lg border border-line bg-page px-3">
          <Search size={16} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={placeholder} aria-label={placeholder}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} // do not submit a surrounding form
            className="w-full bg-transparent py-2 text-sm outline-none" />
        </label>
        <ul className="mt-2 overflow-y-auto" style={{ maxHeight: `${visible * 2}rem` }}>
          {found.slice(0, limit).map((o) => (
            <li key={o.value}>
              <label className="flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-soft">
                <input type="checkbox" checked={selected.includes(o.value)} onChange={() => pick(o.value)}
                  className="size-4 shrink-0 cursor-pointer appearance-none rounded border border-line checked:bg-yellow" />
                <span className="min-w-0">
                  <span className={`block truncate ${o.detail ? "font-bold" : ""}`}>{o.label}</span>
                  {o.detail?.map((line, i) => <span key={i} className="block text-xs text-muted">{line}</span>)}
                </span>
              </label>
            </li>
          ))}
          {limit && found.length > limit && <li className="py-2 text-center text-xs text-muted">แสดง {limit} จาก {found.length.toLocaleString()} รายการ พิมพ์เพื่อค้นหา</li>}
          {found.length === 0 && <li className="py-3 text-center text-sm text-muted">{emptyText}</li>}
        </ul>
      </div>
    </>
  );
}