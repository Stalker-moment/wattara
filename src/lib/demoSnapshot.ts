import snapshotJson from "./demoSnapshotData.json";
import { runNmfDisaggregation, type DisaggregationOptions, type RawSeriesPoint } from "./alinNmf";
import type { DisaggregationResult } from "@/types/alin";

type SnapshotRow = [string, number, number, number | null, number, number];

export const DEMO_SNAPSHOT_DATE = snapshotJson.date;
export const DEMO_SNAPSHOT_NOTE = snapshotJson.note;

export function buildDemoSnapshotResult(
  granularity: "minutely" | "hourly" = "minutely",
  hour: number | "all" = "all",
  options?: DisaggregationOptions,
): DisaggregationResult {
  const rows = snapshotJson.rows as SnapshotRow[];
  const date = snapshotJson.date;

  if (granularity === "hourly") {
    const byHour = new Map<
      number,
      {
        powerSum: number;
        voltageSum: number;
        currentSum: number;
        currentCount: number;
        kwhSum: number;
        samples: number;
        count: number;
      }
    >();
    for (const [label, avgPower, avgVoltage, avgCurrent, usageKwh, sampleCount] of rows) {
      const h = Number(label.slice(0, 2));
      const cur = byHour.get(h) ?? {
        powerSum: 0,
        voltageSum: 0,
        currentSum: 0,
        currentCount: 0,
        kwhSum: 0,
        samples: 0,
        count: 0,
      };
      cur.powerSum += avgPower;
      cur.voltageSum += avgVoltage;
      if (avgCurrent != null) {
        cur.currentSum += avgCurrent;
        cur.currentCount += 1;
      }
      cur.kwhSum += usageKwh;
      cur.samples += sampleCount;
      cur.count += 1;
      byHour.set(h, cur);
    }

    const hourlySeries: RawSeriesPoint[] = Array.from({ length: 24 }, (_, h) => {
      const g = byHour.get(h);
      const hh = String(h).padStart(2, "0");
      return {
        label: `${hh}:00`,
        periodKey: `${date}T${hh}`,
        durationHours: 1,
        avgPower: g && g.count ? g.powerSum / g.count : 0,
        avgVoltage: g && g.count ? g.voltageSum / g.count : 0,
        avgCurrent:
          g && g.currentCount ? g.currentSum / g.currentCount : undefined,
        usageKwh: g ? g.kwhSum : 0,
        sampleCount: g ? g.samples : 0,
      };
    });

    return runNmfDisaggregation(
      hourlySeries,
      "hourly",
      `${date} · Snapshot Rekaman Asli (Offline)`,
      1,
      options,
    );
  }

  const filtered =
    typeof hour === "number"
      ? rows.filter(([label]) => Number(label.slice(0, 2)) === hour)
      : rows;

  const minuteSeries: RawSeriesPoint[] = filtered.map(
    ([label, avgPower, avgVoltage, avgCurrent, usageKwh, sampleCount]) => ({
      label,
      periodKey: `${date}T${label}`,
      durationHours: 1 / 60,
      avgPower,
      avgVoltage,
      avgCurrent: avgCurrent ?? undefined,
      usageKwh,
      sampleCount,
    }),
  );

  const label =
    typeof hour === "number"
      ? `${date} · ${String(hour).padStart(2, "0")}:00–${String(hour).padStart(2, "0")}:59 (Snapshot Rekaman)`
      : `${date} · Sehari penuh (Snapshot Rekaman 13 Nov)`;

  return runNmfDisaggregation(minuteSeries, "minutely", label, 1 / 60, options);
}
