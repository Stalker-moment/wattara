"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { useFloatingPanel, FloatingPanel } from "./FloatingPanel";
export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
}
export default function CustomSelect({
  value,
  onChange,
  options,
  ariaLabel,
  disabled = false,
  compact = false,
  noTranslate = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  disabled?: boolean;
  compact?: boolean;
  noTranslate?: boolean;
}) {
  const floating = useFloatingPanel();
  const { anchor, panel, open, show, close, panelProps, id } = floating;
  const search = useRef({ text: "", time: 0 });
  const selected = options.find((o) => o.value === value);
  useEffect(() => {
    if (!open) return;
    const timer = requestAnimationFrame(() => {
      const active =
        panel.current?.querySelector<HTMLButtonElement>(
          '[aria-selected="true"]',
        ) ??
        panel.current?.querySelector<HTMLButtonElement>(
          '[role="option"]:not(:disabled)',
        );
      active?.focus({ preventScroll: true });
      active?.scrollIntoView({ block: "nearest" });
    });
    return () => cancelAnimationFrame(timer);
  }, [open, panel]);
  function navigate(key: string) {
    const list = Array.from(
      panel.current?.querySelectorAll<HTMLButtonElement>(
        '[role="option"]:not(:disabled)',
      ) ?? [],
    );
    const current = list.indexOf(document.activeElement as HTMLButtonElement);
    let index = current;
    if (key === "ArrowDown") index = (current + 1) % list.length;
    if (key === "ArrowUp") index = (current - 1 + list.length) % list.length;
    if (key === "Home") index = 0;
    if (key === "End") index = list.length - 1;
    list[index]?.focus({ preventScroll: true });
    list[index]?.scrollIntoView({ block: "nearest" });
  }
  return (
    <>
      <button
        ref={anchor}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-haspopup="listbox"
        data-value={value}
        disabled={disabled}
        className={`custom-select-trigger ${compact ? "compact" : ""}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            if (!open) show();
            else navigate(e.key);
          }
        }}
      >
        <span>
          {selected?.icon}
          {selected?.label ?? "Pilih opsi"}
        </span>
        <ChevronDown size={14} className={open ? "is-open" : ""} />
      </button>
      <FloatingPanel
        {...panelProps}
        label={ariaLabel}
        role="listbox"
        noTranslate={noTranslate}
        className="custom-select-menu"
      >
        <div
          onKeyDown={(e) => {
            if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
              e.preventDefault();
              navigate(e.key);
            } else if (e.key === "Tab") close(true);
            else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
              const now = performance.now();
              search.current = {
                text:
                  (now - search.current.time < 700 ? search.current.text : "") +
                  e.key.toLocaleLowerCase("id-ID"),
                time: now,
              };
              const option = options.find(
                (o) =>
                  !o.disabled &&
                  o.label
                    .toLocaleLowerCase("id-ID")
                    .startsWith(search.current.text),
              );
              if (option) {
                e.preventDefault();
                const button = Array.from(
                  panel.current?.querySelectorAll<HTMLButtonElement>(
                    '[role="option"]',
                  ) ?? [],
                ).find((b) => b.dataset.value === option.value);
                button?.focus({ preventScroll: true });
                button?.scrollIntoView({ block: "nearest" });
              }
            }
          }}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={value === option.value}
              data-value={option.value}
              disabled={option.disabled}
              tabIndex={-1}
              className="custom-select-option"
              onClick={() => {
                onChange(option.value);
                close(true);
              }}
            >
              <span>
                {option.icon}
                <span>
                  {option.label}
                  {option.description && <small>{option.description}</small>}
                </span>
              </span>
              {value === option.value && <Check size={14} />}
            </button>
          ))}
        </div>
      </FloatingPanel>
    </>
  );
}
