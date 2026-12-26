"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);

  return (
    <dialog ref={ref} onCancel={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-4xl rounded-xl bg-white text-navy backdrop:bg-navy/60 backdrop:backdrop-blur-sm">
      <header className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
        <h2 className="text-xl font-bold">{title}</h2>
        {/* <Button type="button" onClick={onClose} aria-label="ปิด" variant="secondary" className="p-2.5" radius="full">
          <X size={18} />
        </Button> */}
      </header>
      {children}
    </dialog>
  );
}
