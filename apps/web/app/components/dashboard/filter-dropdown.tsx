"use client";

import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

export function FilterDropdown({
  ariaLabel,
  value,
  defaultValue,
  displayLabel,
  options,
  onChange,
  leadingIcon = "none",
  align = "right",
  fullWidth = false,
  onOpen,
}: {
  ariaLabel: string;
  value: string;
  defaultValue?: string;
  displayLabel?: string;
  options: (string | FilterOption)[];
  onChange: (next: string) => void;
  leadingIcon?: "sliders" | "none";
  align?: "left" | "right";
  fullWidth?: boolean;
  onOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const normalized: FilterOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt,
  );

  const selectedOption = normalized.find((o) => o.value === value);
  const isFiltered =
    defaultValue !== undefined ? value !== defaultValue : false;

  useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={"bui-dropdown-wrap" + (fullWidth ? " is-full" : "")}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        className={
          "bui-outline-btn bui-filter-trigger" +
          (isFiltered ? " is-filtered" : "") +
          (open ? " is-open" : "") +
          (fullWidth ? " is-full" : "")
        }
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (next) onOpen?.();
            return next;
          });
        }}
      >
        {leadingIcon === "sliders" && (
          <SlidersHorizontal size={15} aria-hidden="true" />
        )}
        <span className="bui-filter-label">
          {displayLabel ?? selectedOption?.label ?? value}
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={"bui-filter-chev" + (open ? " is-rotated" : "")}
        />
      </button>

      {open && (
        <div
          className={
            "bui-popover-menu bui-filter-menu" +
            (align === "left" ? " is-left" : "") +
            (fullWidth ? " is-full" : "")
          }
          role="menu"
        >
          {normalized.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={active ? "is-selected" : ""}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
              >
                <span>{opt.label}</span>
                {active && (
                  <Check
                    size={14}
                    aria-hidden="true"
                    className="bui-filter-check"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

