import { NextResponse } from "next/server";
import { fetchPzemHistory } from "@/lib/pzemHistoryServer";
import { DEFAULT_AUTH_TOKEN } from "@/lib/serverAuth";
import { aggregateRawCurrent } from "@/lib/rawCurrent";
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const date = q.get("date") ?? "";
  const hours = [
    ...new Set((q.get("hours") ?? "").split(",").filter(Boolean).map(Number)),
  ];
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date ||
    !hours.length ||
    hours.length > 24 ||
    hours.some((h) => !Number.isInteger(h) || h < 0 || h > 23)
  )
    return NextResponse.json(
      { error: "Tanggal atau jam tidak valid" },
      { status: 400 },
    );
  let raw: unknown;
  try {
    raw = await fetchPzemHistory(
      `logs?date=${date}&startDate=${encodeURIComponent(date + "T00:00:00+07:00")}&endDate=${encodeURIComponent(date + "T23:59:59.999+07:00")}&limit=10000&order=asc`,
      DEFAULT_AUTH_TOKEN,
      q.get("refresh") === "1",
    );
  } catch {
    return NextResponse.json(
      { error: "Log arus tidak dapat dimuat" },
      { status: 502 },
    );
  }
  const points = hours.map((hour) => ({
    hour,
    ...aggregateRawCurrent(raw, date, hour),
  }));
  return NextResponse.json(
    { date, source: "raw-logs", points },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
