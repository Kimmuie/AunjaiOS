import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";

export type RowAction = {
  label: string; // shown as a tooltip and read by screen readers
  icon: LucideIcon;
  onClick?: () => void;
  disabled?: boolean;
};

/** The small square buttons under จัดการ, the same size everywhere. */
export function RowActions({ actions }: { actions: RowAction[] }) {
  return (
    <div className="flex justify-center gap-2">
      {actions.map(({ label, icon: Icon, onClick, disabled }) => (
        <Button key={label} variant="secondary" className="flex size-8 shrink-0 items-center justify-center p-0!"
          aria-label={label} title={label} onClick={onClick} disabled={disabled}>
          <Icon size={15} />
        </Button>
      ))}
    </div>
  );
}
