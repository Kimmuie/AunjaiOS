"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

/** A horizontal row you can grab and drag. Touch screens already swipe natively. */
export function DragScroll({ className, children }: { className?: string; children: React.ReactNode }) {
  const drag = useRef({ down: false, moved: false, x: 0, left: 0 });

  return (
    <div
      className={cn("flex cursor-grab select-none overflow-x-auto [scrollbar-width:none] active:cursor-grabbing", className)}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        drag.current = { down: true, moved: false, x: e.clientX, left: e.currentTarget.scrollLeft };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d.down) return;
        if (!d.moved && Math.abs(e.clientX - d.x) > 5) {
          d.moved = true;
          e.currentTarget.setPointerCapture(e.pointerId); // keep dragging outside the row
        }
        if (d.moved) e.currentTarget.scrollLeft = d.left - (e.clientX - d.x);
      }}
      onPointerUp={() => (drag.current.down = false)}
      onPointerCancel={() => (drag.current.down = false)}
      onClickCapture={(e) => {
        // Letting go after a drag must not press a button inside.
        if (drag.current.moved) e.stopPropagation();
        drag.current.moved = false;
      }}
    >
      {children}
    </div>
  );
}
