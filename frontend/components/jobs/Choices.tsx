/** Radio buttons drawn as tiles. The chosen one is navy. */
export function Choices({ options, value, onChange, className = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5" }: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string; // column layout
}) {
  return (
    <div className={`grid gap-2 ${className}`}>
      {options.map((o) => (
        <label key={o.value} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm ${value === o.value ? "border-navy bg-navy text-white" : "border-line bg-soft text-muted"}`}>
          <input type="radio" checked={value === o.value} onChange={() => onChange(o.value)} />{o.label}
        </label>
      ))}
    </div>
  );
}
