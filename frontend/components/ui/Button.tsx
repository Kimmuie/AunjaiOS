import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-yellow text-navy",
  dark: "bg-navy text-white hover:bg-navy-light",
  secondary: "bg-soft text-muted border border-line hover:bg-line",
  danger: "bg-red-soft text-red-text hover:bg-red hover:text-white",
};

type Props = ComponentProps<"button"> & { variant?: keyof typeof variants };

export function Button({ variant = "primary", className, type = "button", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn("cursor-pointer rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-50 transition", variants[variant], className)}
      {...props}
    />
  );
}
