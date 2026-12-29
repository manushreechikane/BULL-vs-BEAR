"use client";

export interface SegmentedOption<T extends string> {
  label: string;
  value: T;
}

export function Segmented<T extends string>({
  options,
  selected,
  onChange,
  ariaLabel,
}: {
  options: (SegmentedOption<T> | T)[];
  selected: T;
  onChange?: (value: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="flex flex-none items-center rounded-medium border border-solid border-rule px-0.5 py-0.5" role="group" aria-label={ariaLabel}>
      {options.map((o) => {
        const opt: SegmentedOption<T> = typeof o === "string" ? { label: String(o), value: o } : o;
        const active = opt.value === selected;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange?.(opt.value)}
            aria-pressed={active}
            className={`rounded-small px-2 py-0.5 text-figure font-figure ${
              active ? "bg-surface-hover text-default-font" : "text-muted-font hover:text-default-font"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
