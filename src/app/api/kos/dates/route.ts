import { NextResponse } from "next/server";
import { DEFAULT_AUTH_TOKEN } from "@/lib/serverAuth";
import { fetchPzemHistory, HistoryError } from "@/lib/pzemHistoryServer";
export async function GET() {
  try {
    // One indexed endpoint instead of computing two daily ranges and a complete year.
    const data = await fetchPzemHistory("available-dates", DEFAULT_AUTH_TOKEN);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Gagal memuat tanggal.",
      },
      { status: error instanceof HistoryError ? error.status : 502 },
    );
  }
}
