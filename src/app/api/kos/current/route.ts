import { NextResponse } from "next/server";
import { authScope, fetchPzemHistory } from "@/lib/pzemHistoryServer";
import { cachedHistory } from "@/lib/historyCache";
import { DEFAULT_AUTH_TOKEN } from "@/lib/serverAuth";
import { mapConcurrent } from "@/lib/historyData";
import {
  aggregateMinutelyCurrent,
  aggregateRawCurrent,
} from "@/lib/rawCurrent";

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const date = q.get("date") ?? "";
  const hours = [
    ...new Set((q.get("hours") ?? "").split(",").filter(Boolean).map(Number)),
  ].sort((a, b) => a - b);

  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    !hours.length ||
    hours.length > 24 ||
    hours.some((h) => !Number.isInteger(h) || h < 0 || h > 23)
  ) {
    return NextResponse.json(
      { error: "Tanggal atau jam tidak valid" },
      { status: 400 },
    );
  }

  const refresh = q.get("refresh") === "1";
  const cacheKey = `current:${authScope(DEFAULT_AUTH_TOKEN)}:${date}:${hours.join(",")}`;

  try {
    const payload = await cachedHistory(
      cacheKey,
      60000,
      async () => {
        // 1. Try raw-logs batch first (fast when querying recent hours)
        let rawLogs: unknown = null;
        try {
          rawLogs = await fetchPzemHistory(
            `logs?date=${date}&startDate=${encodeURIComponent(date + "T00:00:00+07:00")}&endDate=${encodeURIComponent(date + "T23:59:59.999+07:00")}&limit=10000&order=asc`,
            DEFAULT_AUTH_TOKEN,
            refresh,
          );
        } catch {
          rawLogs = null;
        }

        const initial = hours.map((hour) => {
          if (Array.isArray(rawLogs)) {
            return {
              hour,
              source: "raw-logs" as const,
              ...aggregateRawCurrent(rawLogs, date, hour),
            };
          }
          return {
            hour,
            source: "raw-logs" as const,
            current: null as number | null,
            count: 0,
            complete: false,
          };
        });

        // 2. For historical or incomplete hours, supplement from authentic minutely-usage avgCurrent
        const needMinutely = initial.filter(
          (item) => item.current == null || !item.complete,
        );

        const byHour = new Map<
          number,
          {
            hour: number;
            source: "raw-logs" | "minutely-aggregate";
            current: number | null;
            count: number;
            complete: boolean;
          }
        >(initial.map((item) => [item.hour, item]));

        if (needMinutely.length) {
          const minutelyResults = await mapConcurrent(
            needMinutely,
            6,
            async (item) => {
              try {
                const res = await fetchPzemHistory(
                  `minutely-usage?date=${date}&hour=${item.hour}`,
                  DEFAULT_AUTH_TOKEN,
                  refresh,
                );
                const agg = aggregateMinutelyCurrent(res);
                return { hour: item.hour, ...agg };
              } catch {
                return {
                  hour: item.hour,
                  current: null as number | null,
                  count: 0,
                  minuteCount: 0,
                  complete: false,
                };
              }
            },
          );

          for (const m of minutelyResults) {
            const existing = byHour.get(m.hour);
            if (
              m.current != null &&
              (existing?.current == null ||
                (!existing.complete && m.count >= (existing.count || 0)))
            ) {
              byHour.set(m.hour, {
                hour: m.hour,
                source: "minutely-aggregate",
                current: m.current,
                count: m.count,
                complete: m.complete,
              });
            }
          }
        }

        const points = hours.map((h) => byHour.get(h)!);
        const hasMinutely = points.some(
          (p) => p.source === "minutely-aggregate" && p.current != null,
        );
        return {
          date,
          source: hasMinutely ? "minutely-aggregate" : "raw-logs",
          points,
        };
      },
      refresh,
    );

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Log arus tidak dapat dimuat" },
      { status: 502 },
    );
  }
}
