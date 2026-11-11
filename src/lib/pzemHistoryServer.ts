import "server-only";
import { createHash } from "node:crypto";
import { API_BASE_URL, KOS_DEVICE_ID } from "./apiConfig";
import { cachedHistory } from "./historyCache";
export class HistoryError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}
export function authScope(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
export async function fetchPzemHistory(
  endpoint: string,
  token: string,
  refresh = false,
): Promise<unknown> {
  return cachedHistory(
    `raw:${authScope(token)}:${endpoint}`,
    /^(monthly|yearly|daily)-usage/.test(endpoint) ? 300000 : 60000,
    async () => {
      let res: Response;
      try {
        res = await fetch(
          `${API_BASE_URL}/api/device/pzem/${KOS_DEVICE_ID}/${endpoint}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
            signal: AbortSignal.timeout(45000),
          },
        );
      } catch (error) {
        if (
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError")
        )
          throw new HistoryError(
            "Server sensor belum selesai menghitung rentang ini. Coba muat ulang atau buka rentang yang lebih kecil.",
            504,
          );
        throw new HistoryError("Tidak dapat menghubungi server sensor.");
      }
      if (!res.ok)
        throw new HistoryError(
          `Server sensor mengembalikan HTTP ${res.status}.`,
          res.status,
        );
      return res.json();
    },
    refresh,
  );
}
