"use client";

import { useState } from "react";
import { useDismissOnOutside } from "@/hooks/useDismissOnOutside";
import { Check, ChevronDown } from "lucide-react";

export type MultiSelectOption<T extends string> = {
  value: T;
  label: string;
};

const TRIGGER_CLASS =
  "flex h-8 w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/**
 * Dropdown that behaves like a native `<select>` (closed by default, opens on
 * click, closes on outside click / Escape) but keeps multiple options
 * selected instead of replacing the value on each choice.
 */
export function MultiSelect<T extends string>({
  options,
  selected,
  onToggle,
  placeholder = "Seleccionar",
  className = "",
  id,
  labelId,
}: {
  options: MultiSelectOption<T>[];
  selected: T[];
  onToggle: (value: T) => void;
  placeholder?: string;
  className?: string;
  id?: string;
  /** Id of the visible label; the trigger is named by it and its selection. */
  labelId?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useDismissOnOutside(open, () => setOpen(false));

  const summary =
    selected.length === 0
      ? placeholder
      : selected.length === options.length
        ? "Todos"
        : selected.length === 1
          ? (options.find((o) => o.value === selected[0])?.label ?? selected[0])
          : `${selected.length} seleccionados`;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        id={id}
        aria-labelledby={id && labelId ? `${labelId} ${id}` : undefined}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={TRIGGER_CLASS}
      >
        <span className="truncate">{summary}</span>
        <ChevronDown size={14} className="shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-10 mt-1 w-full min-w-max rounded-lg border border-border bg-popover p-1 shadow-md"
        >
          {options.map((opt) => {
            const active = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => onToggle(opt.value)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted/50"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input"
                  }`}
                >
                  {active && <Check size={12} />}
                </span>
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
