import type { DisaggregatedPoint } from "../types/alin";
import type { RawSeriesPoint } from "./alinNmf";
export type Granularity =
  "minutely" | "hourly" | "daily" | "monthly" | "yearly";
export const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];
export function jakartaDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
export function finite(value: unknown, fallback = 0) {
  const n = Number(value);
  return value != null && Number.isFinite(n) ? n : fallback;
}
function optional(value: unknown) {
  return value == null ? undefined : finite(value);
}
export interface HistoryPeriod {
  granularity: Granularity;
  date: string;
  year: number;
  month: number;
  hour?: number;
}
export function normalizeHistory(
  payload: unknown,
  period: HistoryPeriod,
): RawSeriesPoint[] {
  const keys = {
    minutely: "minutes",
    hourly: "hours",
    daily: "days",
    monthly: "months",
    yearly: "years",
  };
  const envelope =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : {};
  const raw = Array.isArray(payload)
    ? payload
    : envelope[keys[period.granularity]];
  if (!Array.isArray(raw))
    throw new Error("Format data riwayat dari server tidak sesuai.");
  return raw
    .map((value, index) => {
      const row = value as Record<string, unknown>;
      const hour = finite(row.hour, period.hour ?? index),
        minute = finite(row.minute, index),
        month = finite(row.month, index + 1),
        year = finite(row.year, period.year);
      // Some backend dates mark the snapshot at the next midnight. dateLabel is the display day.
      const day = finite(
        row.day,
        typeof row.dateLabel === "string"
          ? parseInt(row.dateLabel, 10)
          : typeof row.date === "string"
            ? Number(jakartaDate(new Date(row.date)).slice(8, 10))
            : index + 1,
      );
      let durationHours = 1,
        label = String(row.label ?? ""),
        periodKey = period.date;
      switch (period.granularity) {
        case "minutely":
          durationHours = 1 / 60;
          label = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
          periodKey = `${period.date}T${label}`;
          break;
        case "hourly":
          label = String(row.label ?? `${String(hour).padStart(2, "0")}:00`);
          periodKey = `${period.date}T${String(hour).padStart(2, "0")}:00`;
          break;
        case "daily":
          durationHours = 24;
          label = `${String(day).padStart(2, "0")} ${MONTH_NAMES[period.month - 1]}`;
          periodKey = `${period.year}-${String(period.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          break;
        case "monthly":
          durationHours = daysInMonth(period.year, month) * 24;
          label = MONTH_NAMES[month - 1] ?? String(month);
          periodKey = `${period.year}-${String(month).padStart(2, "0")}`;
          break;
        case "yearly":
          durationHours = (daysInMonth(year, 2) === 29 ? 366 : 365) * 24;
          label = String(year);
          periodKey = String(year);
          break;
      }
      const energy = row.usageKwh ?? row.deltaKwh ?? row.totalKwh;
      const usageKwh = energy == null ? undefined : Math.max(0, finite(energy));
      const avgPower =
        row.avgPower == null
          ? ((usageKwh ?? 0) * 1000) / durationHours
          : Math.max(0, finite(row.avgPower));
      return {
        label,
        periodKey,
        durationHours,
        avgPower,
        usageKwh,
        avgVoltage: optional(row.avgVoltage),
        avgCurrent: optional(
          row.avgCurrent ?? row.current ?? row.averageCurrent,
        ),
        pf: optional(row.pf ?? row.avgPf),
        apparentPower: optional(row.apparentPower),
        reactivePower: optional(row.reactivePower),
        sampleCount: optional(row.count),
        maxPower: optional(row.maxPower),
      };
    })
    .sort((a, b) => a.periodKey.localeCompare(b.periodKey));
}

/** Complete data stays intact; only the canvas uses duration-weighted display buckets. */
export type HistoryChartPoint = DisaggregatedPoint & {
  deviceEnergy?: Record<string, number>;
};
export function historyChartPoints(
  points: DisaggregatedPoint[],
  maxPoints = 360,
): HistoryChartPoint[] {
  const size = Math.max(1, Math.ceil(points.length / Math.max(1, maxPoints)));
  if (size === 1) return points;
  const output: HistoryChartPoint[] = [];
  for (let offset = 0; offset < points.length; offset += size) {
    const group = points.slice(offset, offset + size);
    const duration = group.reduce((s, p) => s + (p.durationHours ?? 1 / 60), 0);
    const weight = (p: DisaggregatedPoint) =>
      (p.durationHours ?? 1 / 60) / duration;
    const ids = new Set(group.flatMap((p) => Object.keys(p.powers)));
    output.push({
      ...group[0],
      durationHours: duration,
      actualPower: group.reduce((s, p) => s + p.actualPower * weight(p), 0),
      usageKwh: group.reduce((s, p) => s + p.usageKwh, 0),
      powers: Object.fromEntries(
        [...ids].map((id) => [
          id,
          group.reduce((s, p) => s + (p.powers[id] ?? 0) * weight(p), 0),
        ]),
      ),
      deviceEnergy: Object.fromEntries(
        [...ids].map((id) => [
          id,
          group.reduce(
            (sum, p) =>
              sum +
              (p.actualPower > 0
                ? (p.usageKwh * (p.powers[id] ?? 0)) / p.actualPower
                : id === "unidentified"
                  ? p.usageKwh
                  : 0),
            0,
          ),
        ]),
      ),
      sampleCount: group.every((p) => p.sampleCount != null)
        ? group.reduce((s, p) => s + p.sampleCount!, 0)
        : undefined,
      maxPower: Math.max(...group.map((p) => p.maxPower ?? p.actualPower)),
    });
  }
  return output;
}
export async function mapConcurrent<T, R>(
  items: T[],
  limit: number,
  read: (item: T) => Promise<R>,
): Promise<R[]> {
  const output: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      output[index] = await read(items[index]);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(items.length, Math.max(1, limit)) }, worker),
  );
  return output;
}

export interface HistoryNavigationRange {
  granularity: Granularity;
  date: string;
  hour: number | "all";
  year: number;
  month: number;
}
export function shiftHistoryRange(
  range: HistoryNavigationRange,
  direction: -1 | 1,
): HistoryNavigationRange | null {
  if (range.granularity === "yearly") return null;
  const [year, month, day] = range.date.split("-").map(Number);
  const date = new Date(
    Date.UTC(year, month - 1, day, range.hour === "all" ? 0 : range.hour),
  );
  if (range.granularity === "minutely" && range.hour !== "all")
    date.setUTCHours(date.getUTCHours() + direction);
  else if (range.granularity === "minutely" || range.granularity === "hourly")
    date.setUTCDate(date.getUTCDate() + direction);
  else if (range.granularity === "daily") {
    date.setUTCFullYear(range.year, range.month - 1, 1);
    date.setUTCMonth(date.getUTCMonth() + direction);
  } else {
    date.setUTCFullYear(range.year + direction, 0, 1);
  }
  if (date.getUTCFullYear() < 2000 || date.getUTCFullYear() > 2100) return null;
  return {
    ...range,
    date: date.toISOString().slice(0, 10),
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    hour: range.hour === "all" ? "all" : date.getUTCHours(),
  };
}
export function historyRangeLabel(range: HistoryNavigationRange) {
  if (range.granularity === "yearly") return "Riwayat lintas tahun";
  if (range.granularity === "monthly") return `Tahun ${range.year}`;
  if (range.granularity === "daily")
    return `${MONTH_NAMES[range.month - 1]} ${range.year}`;
  const date = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(range.date + "T12:00:00Z"));
  return range.granularity === "minutely" && range.hour !== "all"
    ? `${date} · ${String(range.hour).padStart(2, "0")}:00–${String(range.hour).padStart(2, "0")}:59`
    : `${date} · Sehari penuh`;
}
