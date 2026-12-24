import type { ComponentProps } from "react";

export function TextField({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input className="mt-1 w-full rounded-lg border border-line bg-page px-3 py-2 font-normal" {...props} />
    </label>
  );
}
