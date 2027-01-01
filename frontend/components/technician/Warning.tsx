import { CircleAlert } from "lucide-react";

export function Warning({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg bg-red-soft p-3 text-red-text">
      <CircleAlert size={22} className="mt-1 shrink-0" />
      <div>
        <p className="font-bold">{title}</p>
        <p className="whitespace-pre-line text-xs">{children}</p>
      </div>
    </div>
  );
}
