"use client";

import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";

type Props = ComponentProps<"input"> & {
  label: string;
  icon?: LucideIcon;
};

export function TextField({
  label,
  icon: Icon,
  type,
  required,
  readOnly,
  value,
  defaultValue,
  ...props
}: Props) {
  const [show, setShow] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isPassword = type === "password";
  const isDate = type === "date";
  const inputType = isPassword && show ? "text" : type;

  const openDatePicker = () => {
    if (isDate && !readOnly) {
      inputRef.current?.showPicker();
    }
  };

  return (
    <label className="block text-sm font-semibold text-muted">
      {label} {required && <span className="text-red-text">*</span>}

      <span
        onClick={openDatePicker}
        className={`mt-1 flex items-center gap-2 rounded-lg text-muted ${
          readOnly
            ? "px-1"
            : "border border-line bg-page px-3"
        } ${isDate && !readOnly ? "cursor-pointer" : ""}`}
      >
        {Icon && <Icon size={18} />}

        {readOnly ? (
          <span className="w-full min-w-0 py-1 text-base font-normal text-muted">
            {value ?? defaultValue ?? "—"}
          </span>
        ) : (
          <input
            {...props}
            ref={inputRef}
            value={value}
            defaultValue={defaultValue}
            required={required}
            readOnly={readOnly}
            type={inputType}
            className={`w-full min-w-0 bg-transparent py-2.5 text-base font-normal text-muted outline-none ${
              isDate ? "cursor-pointer" : ""
            }`}
          />
        )}

        {isPassword && !readOnly && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            aria-label={show ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
            className="cursor-pointer"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </span>
    </label>
  );
}