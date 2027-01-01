"use client";

import { useId, useRef } from "react";
import { acTypes, costTitles, itemTypes, type JobChange } from "./types";

/** "ถูกแก้ไข": hover (or tap on a phone) to see what the team leader changed. Shows nothing without changes. */
export function EditedBadge({ changes }: { changes?: JobChange[] }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  if (!changes?.length) return null;

  // A popover sits above everything, so the table's scroll box and the modal cannot cut it off.
  function show() {
    const pop = card.current!;
    if (!pop.matches(":popover-open")) pop.showPopover();
    const at = button.current!.getBoundingClientRect();
    const below = at.bottom + 6;
    pop.style.left = `${Math.max(8, Math.min(at.left, window.innerWidth - pop.offsetWidth - 8))}px`;
    pop.style.top = `${below + pop.offsetHeight > window.innerHeight ? Math.max(8, at.top - pop.offsetHeight - 6) : below}px`;
  }

  return (
    <>
      <button ref={button} type="button" aria-describedby={id} onClick={show}
        onPointerEnter={(e) => e.pointerType === "mouse" && show()}
        onPointerLeave={(e) => e.pointerType === "mouse" && card.current?.hidePopover()}
        className="cursor-pointer rounded border border-yellow bg-yellow-soft px-2 py-0.5 text-xs font-semibold text-yellow-text">
        ถูกแก้ไข
      </button>
      <div ref={card} id={id} popover="auto"
        className="inset-auto m-0 max-h-[60dvh] w-64 space-y-3 overflow-y-auto whitespace-normal rounded-xl border border-line bg-white p-3 text-left text-xs font-normal text-muted shadow-lg">
        {changes.map((c) => <Change key={c.id} change={c} />)}
      </div>
    </>
  );
}

type Field = [label: string, now: string | null, before: string | null, always?: boolean];

function Change({ change: { kind, item, itemBefore, cost, costBefore } }: { change: JobChange }) {
  const changed = kind === "Changed";
  const text = (n: number | null | undefined, unit = "") => (n == null ? null : `${n.toLocaleString()}${unit}`);
  const title = item ? itemTypes[item.itemType] : costTitles[cost!.type ?? "ExtraCharge"];
  const titleBefore = itemBefore && itemTypes[itemBefore.itemType];

  // "always" fields give context. The others appear only when they changed (or the row is new).
  const fields: Field[] = item
    ? [
        ["ประเภท", item.acType && acTypes[item.acType], itemBefore?.acType ? acTypes[itemBefore.acType] : null, true],
        ["ขนาด", text(item.btu, " BTU"), text(itemBefore?.btu, " BTU"), true],
        ["จำนวน", text(item.qty, " เครื่อง"), text(itemBefore?.qty, " เครื่อง"), true],
        ["ยี่ห้อ", item.brand, itemBefore?.brand ?? null],
        ["รุ่น", item.model, itemBefore?.model ?? null],
        ["หมายเหตุ", item.note, itemBefore?.note ?? null],
        // Older records have no "before" price, so nothing is compared for them.
        ...(itemBefore && itemBefore.unitPrice == null ? [] : [["ราคา/เครื่อง", text(item.unitPrice), text(itemBefore?.unitPrice)] as Field]),
      ]
    : [
        ["รายละเอียด", cost!.description, costBefore?.description ?? null, true],
        ["ราคาต่อหน่วย", text(cost!.unitPrice), text(costBefore?.unitPrice), true],
        ["จำนวน", text(cost!.qty), text(costBefore?.qty), true],
        ["หมายเหตุ", cost!.note, costBefore?.note ?? null],
      ];

  return (
    <div>
      <p className="font-bold text-navy">
        {changed && titleBefore && titleBefore !== title ? `${titleBefore} > ${title}` : title}
        {kind === "Added" && <span className="text-green-text"> (เพิ่มใหม่)</span>}
        {kind === "Removed" && <span className="text-red-text"> (ลบออก)</span>}
      </p>
      {fields.map(([label, now, before, always]) => {
        const differs = changed && now !== before;
        if (!differs && !(now && (always || kind === "Added"))) return null;
        return (
          <p key={label}>
            {label}: {differs ? <b className="text-yellow-text">{before || "-"} &gt; {now || "-"}</b> : now}
          </p>
        );
      })}
    </div>
  );
}