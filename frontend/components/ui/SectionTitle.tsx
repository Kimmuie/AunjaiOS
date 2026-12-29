import type { LucideIcon } from "lucide-react";

/** A section heading with an optional icon in front. */
export function SectionTitle({ icon: Icon, strokeWidth = 2.5, children }:
  { icon?: LucideIcon; strokeWidth?: number; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 font-bold">
      {Icon && <Icon size={18} strokeWidth={strokeWidth} />}{children}
    </h3>
  );
}