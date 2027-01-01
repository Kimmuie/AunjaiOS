"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

type ConfirmOptions = {
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
};
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

// <AlertHost /> registers these, so plain functions can open alerts from any file.
let showToast: (message: string) => void = () => {};
let showConfirm: (pending: Pending) => void = (p) => p.resolve(false);

/** Small message that drops from the top and disappears after 3 seconds. */
export const toast = (message: string) => showToast(message);

/** Modal with Cancel and an action button. Resolves true only if the action is pressed. */
export const confirmAlert = (options: ConfirmOptions) =>
  new Promise<boolean>((resolve) => showConfirm({ ...options, resolve }));

/** Put this once in the root layout. */
export function AlertHost() {
  const [message, setMessage] = useState<{ id: number; text: string }>();
  const [pending, setPending] = useState<Pending>();
  const dialog = useRef<HTMLDialogElement>(null);
  const tray = useRef<HTMLDivElement>(null);

  useEffect(() => {
  const box = tray.current;
  if (!message || !box) return;
  if (box.matches(":popover-open")) box.hidePopover();
  box.showPopover();
}, [message]);

  useEffect(() => {
    let id = 0;
    let timer: ReturnType<typeof setTimeout>;
    let current: Pending | undefined;

    showToast = (text) => {
      clearTimeout(timer); // a new message replaces the old one and gets a full 3 seconds
      setMessage({ id: ++id, text });
      timer = setTimeout(() => setMessage(undefined), 3000);
    };
    showConfirm = (next) => {
      current?.resolve(false); // never leave an older question waiting
      current = next;
      setPending(next);
    };
    return () => clearTimeout(timer);
  }, []);

  // showModal() gives focus trapping and the Esc key for free.
  useEffect(() => {
    if (pending && !dialog.current?.open) dialog.current?.showModal();
  }, [pending]);

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(undefined);
  };

  return (
    <>
      <div ref={tray} popover="manual" role="status"
  className="pointer-events-none fixed inset-x-0 top-4 bottom-auto m-0 w-full max-w-none justify-center overflow-visible border-0 bg-transparent p-0 px-4 open:flex">
        {message && (
          <p key={message.id}
            className="rounded-lg bg-white border border-line px-4 py-2.5 text-sm font-semibold text-red-text shadow-lg transition duration-300 starting:-translate-y-8 starting:opacity-0">
            {message.text}
          </p>
        )}
      </div>

      {pending && (
        <dialog ref={dialog} onCancel={() => close(false)} aria-labelledby="alert-title" aria-describedby="alert-text"
          onClick={(e) => e.target === e.currentTarget && close(false)}
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl bg-white p-6 text-center text-navy backdrop:bg-navy/50 backdrop:backdrop-blur-sm">
          <h2 id="alert-title" className="mt-1 text-lg font-bold text-red-text">{pending.title}</h2>
          <p id="alert-text" className="mt-1 whitespace-pre-line text-sm text-muted">{pending.description}</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => close(false)}>{pending.cancelText ?? "ยกเลิก"}</Button>
            <Button variant="danger" onClick={() => close(true)}>{pending.confirmText ?? "ยืนยัน"}</Button>
          </div>
        </dialog>
      )}
    </>
  );
}