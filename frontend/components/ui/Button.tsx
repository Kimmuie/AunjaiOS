import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-yellow text-navy hover:bg-yellow-hover",
  dark: "bg-navy text-white hover:bg-navy-light",
  secondary: "bg-soft text-muted border border-line hover:bg-line",
  danger: "bg-red-soft text-red-text hover:bg-red hover:text-white",
};

const radiusStyles = {
  none: "rounded-none",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  full: "rounded-full",
};

type Props = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  radius?: keyof typeof radiusStyles;
};


export function Button({ variant = "primary", className, type = "button", radius="lg", ...props }: Props) {
  return (
    <button
      type={type}
      className={cn(`cursor-pointer rounded-${radius} px-4 py-2.5 text-sm font-semibold disabled:opacity-50 transition`, variants[variant], radiusStyles[radius], className)}
      {...props}
    />
  );
}
