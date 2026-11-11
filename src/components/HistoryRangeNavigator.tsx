"use client";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import {
  historyRangeLabel,
  shiftHistoryRange,
  type HistoryNavigationRange,
} from "@/lib/historyData";
export default function HistoryRangeNavigator({
  range,
  onChange,
  loading = false,
}: {
  range: HistoryNavigationRange;
  onChange: (range: HistoryNavigationRange) => void;
  loading?: boolean;
}) {
  if (range.granularity === "yearly") return null;
  const hour = range.granularity === "minutely" && range.hour !== "all";
  const unit = hour
    ? "Jam"
    : range.granularity === "daily"
      ? "Bulan"
      : range.granularity === "monthly"
        ? "Tahun"
        : "Hari";
  const previous = shiftHistoryRange(range, -1),
    next = shiftHistoryRange(range, 1);
  return (
    <nav
      className="history-range-navigator"
      aria-label="Navigasi rentang grafik"
    >
      <div className="range-step-buttons">
        <button
          type="button"
          aria-label={`${unit} sebelumnya`}
          disabled={!previous}
          onClick={() => previous && onChange(previous)}
        >
          <ChevronLeft size={17} />
          <span>Sebelumnya</span>
        </button>
        <div className="range-current" aria-live="polite">
          <span>{loading ? "Sedang memuat rentang" : "Rentang grafik"}</span>
          <strong>{historyRangeLabel(range)}</strong>
        </div>
        <button
          type="button"
          aria-label={`${unit} berikutnya`}
          disabled={!next}
          onClick={() => next && onChange(next)}
        >
          <span>Berikutnya</span>
          <ChevronRight size={17} />
        </button>
      </div>
      {hour && (
        <button
          type="button"
          className="range-overview-button"
          onClick={() => onChange({ ...range, hour: "all" })}
        >
          <Expand size={13} />
          Sehari penuh
        </button>
      )}
    </nav>
  );
}
