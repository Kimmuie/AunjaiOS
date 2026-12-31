import { Phone } from "lucide-react";
import { cn } from "@/lib/cn";

/** Opens the phone's dialler. Big enough to hit with a thumb. */
export function CallButton({ phone, name, className }: { phone: string; name: string; className?: string }) {
  return (
    <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} aria-label={`โทรหา${name}`}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-lg border border-line bg-soft text-muted hover:bg-line", className)}>
      <Phone size={20} />
    </a>
  );
}
