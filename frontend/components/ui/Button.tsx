import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-yellow text-navy",
  dark: "bg-navy text-white hover:bg-navy-light",
  secondary: "bg-soft text-navy border border-line",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof variants };

export function Button({ variant = "primary", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn("rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50", variants[variant], className)}
      {...props}
    />
  );
}
