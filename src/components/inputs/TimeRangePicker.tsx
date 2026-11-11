"use client";
import { useState } from "react";
import { Clock, ChevronDown, ArrowRight } from "lucide-react";
import CustomSelect from "./CustomSelect";
import { FloatingPanel, useFloatingPanel } from "./FloatingPanel";
export type HourRange = [number, number];
const hour = (n: number) => `${String(n).padStart(2, "0")}:00`;
export default function TimeRangePicker({
  value,
  onChange,
}: {
  value: HourRange;
  onChange: (range: HourRange) => void;
}) {
  const { anchor, open, show, close, panelProps } = useFloatingPanel(340, 360);
  const [draft, setDraft] = useState<HourRange>(value);
  const options = Array.from({ length: 24 }, (_, i) => ({
    value: String(i),
    label: hour(i),
  }));
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="custom-select-trigger time-range-trigger"
        aria-label="Rentang waktu"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelProps.id : undefined}
        onClick={() => {
          if (open) close();
          else {
            setDraft(value);
            show();
          }
        }}
      >
        <span>
          <Clock size={16} />
          {value[0] === 0 && value[1] === 23
            ? "Sepanjang hari"
            : `${hour(value[0])} – ${hour(value[1]).slice(0, 2)}:59`}
        </span>
        <ChevronDown size={14} />
      </button>
      <FloatingPanel
        {...panelProps}
        label="Pilih rentang waktu"
        className="time-range-panel"
      >
        <div className="time-range-heading">
          <strong>Rentang waktu</strong>
          <span>Pilih jam dalam tanggal ini</span>
        </div>
        <div className="time-range-presets">
          {(
            [
              { label: "Sehari", range: [0, 23] },
              { label: "Pagi", range: [6, 11] },
              { label: "Siang", range: [12, 17] },
              { label: "Malam", range: [18, 23] },
            ] as { label: string; range: HourRange }[]
          ).map((p) => (
            <button
              type="button"
              key={p.label}
              aria-pressed={draft[0] === p.range[0] && draft[1] === p.range[1]}
              onClick={() => setDraft(p.range)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="time-range-fields">
          <label>
            Dari
            <CustomSelect
              ariaLabel="Jam mulai"
              value={String(draft[0])}
              options={options}
              onChange={(v) =>
                setDraft([Number(v), Math.max(Number(v), draft[1])])
              }
            />
          </label>
          <ArrowRight size={16} />
          <label>
            Sampai jam
            <CustomSelect
              ariaLabel="Jam akhir"
              value={String(draft[1])}
              options={options.map((o) => ({
                ...o,
                disabled: Number(o.value) < draft[0],
              }))}
              onChange={(v) => setDraft([draft[0], Number(v)])}
            />
          </label>
        </div>
        <p className="time-range-hint">
          Termasuk seluruh menit pada jam akhir. Filter berlaku pada tabel; JSON
          tetap lengkap.
        </p>
        <div className="time-range-actions">
          <button type="button" onClick={() => close(true)}>
            Batal
          </button>
          <button
            type="button"
            className="accent-button"
            onClick={() => {
              onChange(draft);
              close(true);
            }}
          >
            Terapkan rentang
          </button>
        </div>
      </FloatingPanel>
    </>
  );
}
