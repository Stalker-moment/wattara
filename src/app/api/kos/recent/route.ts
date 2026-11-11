import { NextResponse } from "next/server";
import { API_BASE_URL, KOS_DEVICE_ID } from "@/lib/apiConfig";
import { DEFAULT_AUTH_TOKEN } from "@/lib/serverAuth";
import { mergePowerSamples } from "@/lib/monitorHistory";

export async function GET() {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/device/pzem/${KOS_DEVICE_ID}/logs?limit=5`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PZEM_AUTH_TOKEN || DEFAULT_AUTH_TOKEN}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) throw new Error("upstream");
    const logs: unknown = await response.json();
    if (!Array.isArray(logs)) throw new Error("format");
    const points = mergePowerSamples(
      logs.flatMap((row: unknown) => {
        if (!row || typeof row !== "object") return [];
        const r = row as Record<string, unknown>;
        if (typeof r.createdAt !== "string" || r.power == null) return [];
        return [{ timestamp: Date.parse(r.createdAt), power: Number(r.power) }];
      }),
    ).slice(-5);
    return NextResponse.json(
      { points },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        error:
          "Log awal belum tersedia. Grafik akan mengikuti pembacaan langsung.",
      },
      { status: 502 },
    );
  }
}
