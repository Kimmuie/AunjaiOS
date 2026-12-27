"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";

type Props = {
  title: string;
  subtitle?: string;
  showClose?: boolean; // X at the top right, for read-only popups
  onClose: () => void;
  children: React.ReactNode;
};

export function Modal({ title, subtitle, showClose, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-4xl rounded-xl bg-white text-navy backdrop:bg-navy/60 backdrop:backdrop-blur-sm">
      <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {showClose && (
          <Button type="button" onClick={onClose} aria-label="ปิด" variant="secondary" className="p-2.5" radius="full">
            <X size={18} />
          </Button>
        )}
      </header>
      {children}
    </dialog>
  );
}