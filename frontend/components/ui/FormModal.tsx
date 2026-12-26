"use client";

import { useState } from "react";
import { confirmAlert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";

export type FormField = {
  name: string;
  label: string;
  half?: boolean; // true = two fields share a row (always one per row on phones)
  required?: boolean;
  type?: "text" | "number";
  options?: { value: string; label: string }[]; // makes it a dropdown
  placeholder?: string;
  defaultValue?: string | number | null;
};

type Props = {
  title: string;
  fields: FormField[];
  onClose: () => void;
  onDeactivate?: () => Promise<void>;
  onSubmit: (values: Record<string, string>) => Promise<void>; // throw to keep the modal open
};

export function FormModal({ title, fields, onClose, onSubmit, onDeactivate }: Props) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    try {
      await onSubmit(values);
      onClose();
    } catch (err) {
      setError((err as Error).message); // shown inside: a toast would hide behind the modal
      setBusy(false);
    }
  }

  async function deactivate() {
    const ok = await confirmAlert({ title: "ปิดใช้งานรายการนี้?", description: "รายการจะถูกนำออกจากรายการที่เลือกใช้ได้", confirmText: "ปิดใช้งาน" });
    if (!ok || !onDeactivate) return;
    setBusy(true);
    try {
      await onDeactivate();
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <div className="grid max-h-[75dvh] gap-4 overflow-y-auto p-6 sm:grid-cols-2">
          {fields.map(({ name, label, half, options, defaultValue, type = "text", ...rest }) => (
            <div key={name} className={half ? "" : "sm:col-span-2"}>
              {options ? (
                // Not inside a <label>: clicking the list would toggle it again.
                <div className="text-sm font-semibold text-muted">
                  {label} {rest.required && <span className="text-red-text">*</span>}
                  <Dropdown name={name} options={options} className="mt-1" size="md"
                    defaultValue={defaultValue == null ? undefined : String(defaultValue)} />
                </div>
              ) : (
                <TextField name={name} label={label} type={type} placeholder={rest.placeholder} defaultValue={defaultValue ?? ""}
                  min={type === "number" ? 0 : undefined} step={type === "number" ? "any" : undefined} {...rest} />
              )}
            </div>
          ))}
        </div>
        {error && <p role="alert" className="px-6 pb-2 text-sm text-red-text">{error}</p>}
        <footer className="flex justify-between border-t border-line px-6 py-4">
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>ยกเลิก</Button>
            {onDeactivate && <Button variant="danger" disabled={busy} onClick={deactivate}>ปิดใช้งาน</Button>}
          </div>
          <Button type="submit" disabled={busy}>บันทึก</Button>
        </footer>
      </form>
    </Modal>
  );
}