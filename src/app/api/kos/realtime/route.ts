import { NextResponse } from "next/server";
import { API_BASE_URL, KOS_DEVICE_ID } from "@/lib/apiConfig";
import { DEFAULT_AUTH_TOKEN } from "@/lib/serverAuth";
import { analyzeRealtimeLoad } from "@/lib/alinNmf";
export async function GET() {
  try {
    // Always fetch raw telemetry; an old remote inference must never bypass this solver.
    const res = await fetch(
      `${API_BASE_URL}/api/device/pzem/${KOS_DEVICE_ID}/latest`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PZEM_AUTH_TOKEN || DEFAULT_AUTH_TOKEN}`,
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!res.ok)
      return NextResponse.json(
        { error: `Sensor API: HTTP ${res.status}` },
        { status: res.status },
      );
    const data = await res.json();
    const raw = data.latest ?? data.data ?? data;
    if (!raw || raw.power == null || !Number.isFinite(Number(raw.power)))
      return NextResponse.json(
        { error: "Format telemetri tidak valid" },
        { status: 502 },
      );
    return NextResponse.json(analyzeRealtimeLoad(raw), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "Sensor tidak dapat dihubungi. Periksa koneksi dan token API." },
      { status: 502 },
    );
  }
}
