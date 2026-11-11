"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { jakartaDate } from "@/lib/historyData";
import { useFloatingPanel, FloatingPanel } from "./FloatingPanel";
import CustomSelect from "./CustomSelect";
const months = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const iso = (date: Date) => date.toISOString().slice(0, 10);
const civil = (text: string) => new Date(`${text.slice(0, 10)}T12:00:00Z`);
function monthShift(text: string, step: number) {
  const date = civil(text);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + step);
  return iso(date);
}
export default function CustomDatePicker({
  value,
  onChange,
  ariaLabel,
  mode = "date",
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  mode?: "date" | "month";
}) {
  const { anchor, panel, open, show, close, panelProps } = useFloatingPanel(
    316,
    380,
  );
  const [view, setView] = useState(`${value.slice(0, 7)}-01`),
    [today, setToday] = useState("");
  const initialFocus = useRef(false);
  const year = Number(view.slice(0, 4)),
    month = Number(view.slice(5, 7)) - 1;
  const first = civil(view);
  const start = new Date(first);
  start.setUTCDate(1 - ((first.getUTCDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return iso(date);
  });
  const label =
    mode === "month"
      ? `${months[Number(value.slice(5, 7)) - 1]} ${value.slice(0, 4)}`
      : `${Number(value.slice(8, 10))} ${months[Number(value.slice(5, 7)) - 1]} ${value.slice(0, 4)}`;
  useEffect(() => {
    if (!open || !initialFocus.current) return;
    initialFocus.current = false;
    const frame = requestAnimationFrame(() => {
      const selected =
        panel.current?.querySelector<HTMLButtonElement>(
          '[aria-pressed="true"]',
        ) ??
        panel.current?.querySelector<HTMLButtonElement>(
          ".calendar-day:not(.outside-month)",
        );
      selected?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, panel]);
  function pick(next: string) {
    onChange(mode === "month" ? next.slice(0, 7) : next);
    close(true);
  }
  function moveMonth(step: number) {
    setView((v) => monthShift(v, mode === "month" ? step * 12 : step));
  }
  function onGridKey(
    event: React.KeyboardEvent<HTMLButtonElement>,
    date: string,
  ) {
    let offset = 0;
    if (event.key === "ArrowLeft") offset = -1;
    if (event.key === "ArrowRight") offset = 1;
    if (event.key === "ArrowUp") offset = -7;
    if (event.key === "ArrowDown") offset = 7;
    const d = civil(date);
    if (event.key === "Home") offset = -((d.getUTCDay() + 6) % 7);
    if (event.key === "End") offset = 6 - ((d.getUTCDay() + 6) % 7);
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
        "PageUp",
        "PageDown",
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    if (event.key === "PageUp" || event.key === "PageDown") {
      const oldDay = d.getUTCDate();
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() + (event.key === "PageUp" ? -1 : 1));
      d.setUTCDate(
        Math.min(
          oldDay,
          new Date(
            Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
          ).getUTCDate(),
        ),
      );
    } else d.setUTCDate(d.getUTCDate() + offset);
    const target = iso(d);
    if (d.getUTCFullYear() < 2000 || d.getUTCFullYear() > 2100) return;
    setView(target.slice(0, 7) + "-01");
    requestAnimationFrame(() =>
      panel.current
        ?.querySelector<HTMLButtonElement>(`[data-date="${target}"]`)
        ?.focus({ preventScroll: true }),
    );
  }
  return (
    <>
      <button
        ref={anchor}
        type="button"
        className="custom-date-trigger"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-value={value}
        onClick={() => {
          if (open) {
            close();
            return;
          }
          const now = jakartaDate();
          setToday(now);
          setView(`${(value || now).slice(0, 7)}-01`);
          initialFocus.current = true;
          show();
        }}
      >
        <CalendarDays size={15} />
        <span>{label}</span>
      </button>
      <FloatingPanel
        {...panelProps}
        label={mode === "month" ? "Pilih bulan" : "Pilih tanggal"}
        className="custom-calendar"
      >
        <div className="calendar-heading">
          <button
            type="button"
            className="calendar-nav"
            aria-label={
              mode === "month"
                ? "Tahun kalender sebelumnya"
                : "Bulan kalender sebelumnya"
            }
            disabled={year <= 2000 && (mode === "month" || month === 0)}
            onClick={() => moveMonth(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <div className="calendar-selectors">
            {mode === "date" && (
              <CustomSelect
                ariaLabel="Bulan kalender"
                compact
                value={String(month + 1)}
                onChange={(m) => setView(`${year}-${m.padStart(2, "0")}-01`)}
                options={months.map((label, i) => ({
                  value: String(i + 1),
                  label,
                }))}
              />
            )}
            <CustomSelect
              ariaLabel="Tahun kalender"
              compact
              value={String(year)}
              onChange={(y) =>
                setView(`${y}-${String(month + 1).padStart(2, "0")}-01`)
              }
              options={Array.from({ length: 101 }, (_, i) => ({
                value: String(2000 + i),
                label: String(2000 + i),
              }))}
            />
          </div>
          <button
            type="button"
            className="calendar-nav"
            aria-label={
              mode === "month"
                ? "Tahun kalender berikutnya"
                : "Bulan kalender berikutnya"
            }
            disabled={year >= 2100 && (mode === "month" || month === 11)}
            onClick={() => moveMonth(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
        {mode === "month" ? (
          <div className="calendar-month-grid">
            {months.map((name, i) => {
              const date = `${year}-${String(i + 1).padStart(2, "0")}-01`;
              return (
                <button
                  type="button"
                  key={name}
                  aria-label={`${name} ${year}`}
                  aria-pressed={value === date.slice(0, 7)}
                  data-date={date}
                  disabled={
                    Number(date.slice(0, 4)) < 2000 ||
                    Number(date.slice(0, 4)) > 2100
                  }
                  onClick={() => pick(date)}
                >
                  {name.slice(0, 3)}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="calendar-weekdays" aria-hidden="true">
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div
              className="calendar-days"
              role="group"
              aria-label="Tanggal dalam bulan"
            >
              {cells.map((date) => (
                <button
                  type="button"
                  key={date}
                  data-date={date}
                  disabled={
                    Number(date.slice(0, 4)) < 2000 ||
                    Number(date.slice(0, 4)) > 2100
                  }
                  aria-label={`${Number(date.slice(8, 10))} ${months[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`}
                  aria-pressed={value === date}
                  aria-current={today === date ? "date" : undefined}
                  tabIndex={value === date ? 0 : -1}
                  className={`calendar-day ${date.slice(0, 7) !== view.slice(0, 7) ? "outside-month" : ""}`}
                  onKeyDown={(e) => onGridKey(e, date)}
                  onClick={() => pick(date)}
                >
                  {Number(date.slice(8, 10))}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="calendar-footer">
          <button type="button" onClick={() => pick(today)}>
            {mode === "month" ? "Bulan ini" : "Hari ini"}
          </button>
          <button type="button" onClick={() => close(true)}>
            Tutup
          </button>
        </div>
      </FloatingPanel>
    </>
  );
}
