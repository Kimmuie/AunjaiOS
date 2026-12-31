"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";

type Props = {
  title: string;
  subtitle?: string;
  badge?: React.ReactNode; // shown beside the title
  showClose?: boolean; // X at the top right, for read-only popups
  onClose: () => void;
  children: React.ReactNode;
};

export function Modal({ title, subtitle, badge, showClose, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} onCancel={onClose}
      // Every popup has the same height. "open:flex", because plain "flex" would show a closed dialog.
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-4xl flex-col overflow-hidden rounded-xl bg-white text-navy open:flex backdrop:bg-navy/60 backdrop:backdrop-blur-sm">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <h2 className="flex flex-wrap items-center gap-3 text-xl font-bold">{title}{badge}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {showClose && (
          <Button type="button" onClick={onClose} aria-label="ปิด" variant="secondary" className="p-2.5" radius="full">
            <X size={18} />
          </Button>
        )}
      </header>
      {/* The content fills what is left, and only its middle part scrolls; the header and footer stay put.
          The max-h classes inside each popup are overridden here. */}
      <div className="flex min-h-0 flex-1 flex-col *:min-h-0 *:flex-1 [&>div]:max-h-none! [&>div]:overflow-y-auto [&>form]:flex [&>form]:flex-col [&>form>div]:min-h-0 [&>form>div]:max-h-none! [&>form>div]:flex-1 [&>form>div]:content-start [&>form>div]:overflow-y-auto [&_footer]:shrink-0">
        {children}
      </div>
    </dialog>
  );
}