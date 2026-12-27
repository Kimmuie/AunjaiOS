import { cn } from "@/lib/cn";

type Props = { label: string; color: string; className?: string };

export function Pill({ label, color, className }: Props) {
  return (
    <span className={cn("flex min-h-7 min-w-20 items-center justify-center rounded-full border px-2 py-0.5 text-center text-xs font-semibold", color, className)}>
      {label}
    </span>
  );
}