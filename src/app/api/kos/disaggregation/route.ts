import { NextResponse } from "next/server";
import { DEFAULT_AUTH_TOKEN } from "@/lib/serverAuth";
import { runNmfDisaggregation } from "@/lib/alinNmf";
import {
  normalizeHistory,
  mapConcurrent,
  jakartaDate,
  MONTH_NAMES,
  type Granularity,
  type HistoryPeriod,
} from "@/lib/historyData";
import { cachedHistory } from "@/lib/historyCache";
import {
  fetchPzemHistory,
  authScope,
  HistoryError,
} from "@/lib/pzemHistoryServer";
export async function GET(request: Request) {
  try {
    const q = new URL(request.url).searchParams;
    const token = q.get("token") || DEFAULT_AUTH_TOKEN;
    const granularity = q.get("granularity") || "hourly";
    if (
      !["minutely", "hourly", "daily", "monthly", "yearly"].includes(
        granularity,
      )
    )
      throw new HistoryError("Resolusi waktu tidak valid.", 400);
    const date = q.get("date") || jakartaDate();
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    )
      throw new HistoryError("Tanggal tidak valid.", 400);
    const year = Number(q.get("year") || date.slice(0, 4)),
      month = Number(q.get("month") || date.slice(5, 7));
    const hour =
      q.has("hour") && q.get("hour") !== "" ? Number(q.get("hour")) : undefined;
    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      (hour !== undefined && (!Number.isInteger(hour) || hour < 0 || hour > 23))
    )
      throw new HistoryError("Periode waktu tidak valid.", 400);
    const period: HistoryPeriod = {
      granularity: granularity as Granularity,
      date,
      year,
      month,
      hour,
    };
    const key =
      granularity === "yearly"
        ? "yearly"
        : granularity === "monthly"
          ? `monthly:${year}`
          : granularity === "daily"
            ? `daily:${year}:${month}`
            : `${granularity}:${date}:${hour ?? "all"}`;
    const refresh = q.get("refresh") === "1";
    const result = await cachedHistory(
      `result:${authScope(token)}:${key}`,
      ["daily", "monthly", "yearly"].includes(granularity) ? 300000 : 60000,
      async () => {
        let series;
        let label = date;
        if (granularity === "minutely" && hour === undefined) {
          // Keep four requests active without waiting for a slow batch to finish.
          const hours = await mapConcurrent(
            Array.from({ length: 24 }, (_, h) => h),
            4,
            async (h) =>
              normalizeHistory(
                await fetchPzemHistory(
                  `minutely-usage?date=${date}&hour=${h}`,
                  token,
                  refresh,
                ),
                { ...period, hour: h },
              ),
          );
          series = hours.flat();
          label = `${date} · Sehari penuh (00:00–23:59)`;
        } else {
          const endpoint =
            granularity === "minutely"
              ? `minutely-usage?date=${date}&hour=${hour}`
              : granularity === "hourly"
                ? `hourly-usage?date=${date}`
                : granularity === "daily"
                  ? `daily-usage?year=${year}&month=${month}`
                  : granularity === "monthly"
                    ? `monthly-usage?year=${year}`
                    : "yearly-usage";
          series = normalizeHistory(
            await fetchPzemHistory(endpoint, token, refresh),
            period,
          );
          if (granularity === "minutely")
            label = `${date} · ${String(hour).padStart(2, "0")}:00–${String(hour).padStart(2, "0")}:59`;
          if (granularity === "daily")
            label = `${MONTH_NAMES[month - 1]} ${year}`;
          if (granularity === "monthly") label = `Tahun ${year}`;
          if (granularity === "yearly") label = "Riwayat tahunan";
        }
        if (!series.length)
          throw new HistoryError(
            "Belum ada data sensor untuk periode ini.",
            404,
          );
        return runNmfDisaggregation(series, period.granularity, label, 1);
      },
      refresh,
    );
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Gagal memuat riwayat.",
      },
      { status: error instanceof HistoryError ? error.status : 502 },
    );
  }
}
