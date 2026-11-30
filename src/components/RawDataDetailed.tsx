"use client";
import { useEffect, useMemo, useState } from "react";
import CustomSelect from "./inputs/CustomSelect";
import JsonCodeViewer from "./JsonCodeViewer";
import type { DisaggregationResult } from "@/types/alin";
import type { HourRange } from "./inputs/TimeRangePicker";
import {
  FileText,
  Clock,
  Activity,
  Layers,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Download,
  Copy,
  Server,
  Terminal,
} from "lucide-react";

type Log = {
  id?: string;
  deviceId?: string;
  createdAt: string;
  power?: number;
  voltage?: number;
  current?: number;
  energy?: number;
  pf?: number;
  frequency?: number;
};

type LogsResponse = {
  points: Log[];
  count?: number;
  coverage: {
    limit: number;
    oldest: string | null;
    newest: string | null;
  };
  requestedWindow?: {
    date: string | null;
    hour: string | null;
    minute: string | null;
    startDate: string | null;
    endDate: string | null;
  };
  matchesWindow?: boolean;
  historicalQuerySupported?: boolean;
};

const time = (date: string) =>
  new Date(date).toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

const number = (value: unknown, digits = 2) =>
  value != null && Number.isFinite(Number(value))
    ? Number(value).toFixed(digits)
    : "—";

export default function RawDataDetailed({
  date,
  range,
}: {
  date: string;
  range: HourRange;
}) {
  const [chosenHour, setHour] = useState(range[0]);
  const hour = Math.max(range[0], Math.min(range[1], chosenHour));
  const [request, setRequest] = useState<{
    key: string;
    data?: DisaggregationResult;
    error?: string;
  }>();
  const [retry, setRetry] = useState(0);

  // Sample inspector states
  const [selectedMinute, setMinute] = useState<string | null>(null);
  const [scope, setScope] = useState<"minute" | "hour">("minute");
  const [showLiveLogs, setShowLiveLogs] = useState(false);
  const [filterTerm, setFilterTerm] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 50;

  const [logState, setLogState] = useState<{
    key: string;
    data: LogsResponse | null;
    error: string;
  }>({ key: "", data: null, error: "" });
  const [logReload, setLogReload] = useState(0);
  const [json, setJson] = useState(false);
  const [copied, setCopied] = useState(false);

  const key = `${date}:${hour}:${retry}`;

  // Fetch minutely aggregated data
  useEffect(() => {
    const controller = new AbortController();
    fetch(
      `/api/kos/disaggregation?granularity=minutely&date=${date}&hour=${hour}`,
      { signal: controller.signal },
    )
      .then(async (r) => {
        if (!r.ok) throw new Error("Data menit tidak dapat dimuat");
        return r.json();
      })
      .then((data) => {
        if (!controller.signal.aborted) setRequest({ key, data });
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setRequest({ key, error: "Data menit tidak dapat dimuat." });
      });
    return () => controller.abort();
  }, [date, hour, key]);

  const samplesOpen = !!selectedMinute || scope === "hour" || showLiveLogs;
  const logRequestKey = `${date}:${hour}:${scope}:${showLiveLogs ? "live" : "win"}:${logReload}`;

  // Fetch detailed raw logs
  useEffect(() => {
    if (!samplesOpen) return;
    const controller = new AbortController();

    const queryParams = new URLSearchParams({
      date,
      hour: String(hour),
      limit: scope === "hour" ? "5000" : "1000",
    });

    const headers: Record<string, string> = {
      "x-kos-date": date,
      "x-kos-hour": String(hour),
      "x-kos-limit": scope === "hour" ? "5000" : "1000",
    };

    fetch(`/api/kos/raw-logs?${queryParams.toString()}`, {
      headers,
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        if (!r.ok) throw new Error("Log tidak dapat dimuat.");
        return r.json();
      })
      .then((data: LogsResponse) => {
        if (!controller.signal.aborted) {
          setLogState({ key: logRequestKey, data, error: "" });
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError")
          setLogState({ key: logRequestKey, data: null, error: e.message });
      });
    return () => controller.abort();
    // A single bounded batch is reused when navigating minutes.
  }, [samplesOpen, hour, date, scope, showLiveLogs, logReload, logRequestKey]);

  const logLoading = samplesOpen && logState.key !== logRequestKey;
  const logs = logState.key === logRequestKey ? logState.data : null;
  const logError = logState.key === logRequestKey ? logState.error : "";

  const data = request?.key === key ? request.data : undefined;
  const error = request?.key === key ? request.error : undefined;

  const minute = selectedMinute?.startsWith(
    `${date}T${String(hour).padStart(2, "0")}:`,
  )
    ? selectedMinute
    : null;

  // Determine logs matching the chosen window
  const allMatching = useMemo(() => {
    if (!logs?.points) return [];
    if (showLiveLogs) return logs.points;

    if (scope === "minute" && minute) {
      const minuteStart = Date.parse(`${minute}:00+07:00`);
      const minuteEnd = minuteStart + 60000;
      return logs.points.filter((p) => {
        const t = Date.parse(p.createdAt);
        return t >= minuteStart - 1000 && t < minuteEnd + 1000;
      });
    }

    if (scope === "hour") {
      const hourStart = Date.parse(
        `${date}T${String(hour).padStart(2, "0")}:00:00+07:00`,
      );
      const hourEnd = hourStart + 3600000;
      return logs.points.filter((p) => {
        const t = Date.parse(p.createdAt);
        return t >= hourStart - 1000 && t < hourEnd + 1000;
      });
    }

    return logs.points;
  }, [logs, scope, minute, date, hour, showLiveLogs]);

  // Apply search filter
  const displayLogs = useMemo(() => {
    if (!filterTerm.trim()) return allMatching;
    const term = filterTerm.toLowerCase();
    return allMatching.filter((p) => {
      const t = time(p.createdAt).toLowerCase();
      const pow = String(p.power ?? "");
      const volt = String(p.voltage ?? "");
      const curr = String(p.current ?? "");
      return (
        t.includes(term) ||
        pow.includes(term) ||
        volt.includes(term) ||
        curr.includes(term)
      );
    });
  }, [allMatching, filterTerm]);

  // Statistics calculation
  const stats = useMemo(() => {
    if (!allMatching.length) return null;
    const powers = allMatching
      .map((p) => Number(p.power) || 0)
      .filter((v) => Number.isFinite(v));
    const voltages = allMatching
      .map((p) => Number(p.voltage) || 0)
      .filter((v) => Number.isFinite(v));
    const currents = allMatching
      .map((p) => Number(p.current) || 0)
      .filter((v) => Number.isFinite(v));
    const apparents = allMatching.map((p) => {
      const s = (Number(p.voltage) || 0) * (Number(p.current) || 0);
      return Math.max(Number(p.power) || 0, s);
    });

    const avgPower = powers.reduce((a, b) => a + b, 0) / (powers.length || 1);
    const maxPower = Math.max(0, ...powers);
    const avgVoltage = voltages.reduce((a, b) => a + b, 0) / (voltages.length || 1);
    const avgCurrent = currents.reduce((a, b) => a + b, 0) / (currents.length || 1);
    const avgApparent = apparents.reduce((a, b) => a + b, 0) / (apparents.length || 1);

    return {
      count: allMatching.length,
      avgPower,
      maxPower,
      avgVoltage,
      avgCurrent,
      avgApparent,
    };
  }, [allMatching]);

  const newestLogHour = useMemo(() => {
    if (!logs?.points || !logs.points.length) return null;
    const lastPoint = logs.points[logs.points.length - 1];
    const d = new Date(lastPoint.createdAt);
    if (isNaN(d.getTime())) return null;
    const wibHourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      hour: "numeric",
      hour12: false,
    }).format(d);
    const h = Number(wibHourStr);
    return Number.isFinite(h) ? h : null;
  }, [logs]);

  // Pagination slice
  const totalPages = Math.max(1, Math.ceil(displayLogs.length / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = page * pageSize;
    return displayLogs.slice(start, start + pageSize);
  }, [displayLogs, page]);

  function copyJson() {
    navigator.clipboard
      .writeText(JSON.stringify(displayLogs, null, 2))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
  }

  function downloadJson() {
    const filename = showLiveLogs
      ? `wattara-live-logs.json`
      : scope === "minute" && minute
        ? `wattara-log-detailed-${minute.replaceAll(":", "-")}.json`
        : `wattara-log-jam-${date}-${String(hour).padStart(2, "0")}.json`;

    const blob = new Blob(
      [
        JSON.stringify(
          {
            date,
            hour,
            scope,
            minute: scope === "minute" ? minute : null,
            totalLogs: displayLogs.length,
            coverage: logs?.coverage,
            points: displayLogs,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="raw-detailed">
      <div className="panel-heading">
        <div>
          <span className="overline">DETAILED / SENSOR</span>
          <h3>Menit dan sampel asli</h3>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "flex-end", flexWrap: "wrap" }}>
          <label>
            Jam data
            <CustomSelect
              ariaLabel="Jam data detailed"
              value={String(hour)}
              onChange={(v) => {
                setHour(Number(v));
                setMinute(null);
                setScope("minute");
                setShowLiveLogs(false);
              }}
              options={Array.from(
                { length: range[1] - range[0] + 1 },
                (_, i) => ({
                  value: String(range[0] + i),
                  label: `${String(range[0] + i).padStart(2, "0")}:00–${String(range[0] + i).padStart(2, "0")}:59`,
                }),
              )}
            />
          </label>
          <button
            type="button"
            className={scope === "hour" && !showLiveLogs ? "btn-primary is-active" : ""}
            onClick={() => {
              setScope("hour");
              setMinute(null);
              setShowLiveLogs(false);
            }}
            aria-label="Buka seluruh log jam ini"
          >
            <Layers size={14} /> Seluruh log jam ini
          </button>
        </div>
      </div>

      <p className="panel-note">
        Agregat per menit dari sensor PZEM-004T. Tekan <strong>Lihat sampel</strong> pada menit mana pun atau <strong>Seluruh log jam ini</strong> untuk menginspeksi log mentah bertimestamp detik.
      </p>

      {error ? (
        <p role="alert">
          Data menit tidak dapat dimuat.{" "}
          <button onClick={() => setRetry((v) => v + 1)}>Coba lagi</button>
        </p>
      ) : !data ? (
        <p role="status">Memuat data menit…</p>
      ) : (
        <div className="raw-table raw-color-table">
          <table>
            <thead>
              <tr>
                <th>Waktu WIB</th>
                <th className="raw-head-power">Daya rata-rata (W)</th>
                <th className="raw-head-voltage">Tegangan (V)</th>
                <th className="raw-head-current">Avg. Arus (A)</th>
                <th className="raw-head-energy">Energi interval (kWh)</th>
                <th>Sampel sensor</th>
              </tr>
            </thead>
            <tbody>
              {data.points.map((p, i) => {
                const isActiveMinute = selectedMinute === `${date}T${p.label}`;
                const currentUnavailable =
                  p.actualCurrentAvailable === false ||
                  (p.actualCurrentAvailable !== true &&
                    p.actualPower > 0 &&
                    p.actualCurrent === 0);
                return (
                  <tr
                    key={i}
                    style={{
                      background: isActiveMinute
                        ? "color-mix(in srgb, var(--accent) 12%, transparent)"
                        : undefined,
                    }}
                  >
                    <td className="raw-time-value">
                      <span>{p.label}</span>
                    </td>
                    <td className="raw-power-value">{number(p.actualPower)}</td>
                    <td className="raw-voltage-value">
                      {p.actualVoltage > 0 ? number(p.actualVoltage, 1) : "—"}
                    </td>
                    <td className="raw-current-value">
                      {currentUnavailable ? "—" : number(p.actualCurrent, 3)}
                    </td>
                    <td className="raw-energy-value">
                      <span>{number(p.usageKwh, 5)}</span>
                    </td>
                    <td>
                      <button
                        className={isActiveMinute ? "is-active" : ""}
                        aria-label={`Lihat sampel ${p.label}`}
                        onClick={() => {
                          setScope("minute");
                          setShowLiveLogs(false);
                          setMinute(`${date}T${p.label}`);
                        }}
                      >
                        {p.sampleCount ?? "—"} · Lihat sampel
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!data.points.length && (
            <p className="panel-note">Tidak ada data menit pada jam ini.</p>
          )}
        </div>
      )}

      {/* DETAILED RAW LOGS INSPECTOR SECTION */}
      {samplesOpen && (
        <section
          className="raw-samples"
          aria-label="Sampel mentah per menit"
          style={{ scrollMarginTop: "90px" }}
        >
          <div className="panel-heading">
            <div>
              <h3>
                {showLiveLogs
                  ? "Log Telemetri Realtime Sensor PZEM"
                  : scope === "hour"
                    ? `Seluruh Log Sensor · ${date} · Jam ${String(hour).padStart(2, "0")}:00–${String(hour).padStart(2, "0")}:59 WIB`
                    : minute
                      ? `Sampel Log ${minute.replace("T", " · ")} WIB`
                      : "Sampel Log Mentah Sensor"}
              </h3>
              <p className="panel-note">
                {displayLogs.length} data log terperinci ditampilkan. Interval sensor berkisar 2–4 detik per pembacaan.
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                onClick={() => {
                  setMinute(null);
                  setScope("minute");
                  setShowLiveLogs(false);
                  setPage(0);
                  setLogState({ key: "", data: null, error: "" });
                }}
              >
                Tutup inspeksi log
              </button>
            </div>
          </div>

          {/* Scope buttons toggle */}
          <div className="raw-scope-toggle">
            {minute && (
              <button
                type="button"
                className={scope === "minute" && !showLiveLogs ? "is-active" : ""}
                aria-pressed={scope === "minute" && !showLiveLogs}
                onClick={() => {
                  setScope("minute");
                  setShowLiveLogs(false);
                }}
              >
                <Clock size={13} /> Menit {minute.slice(11)} WIB
              </button>
            )}
            <button
              type="button"
              className={scope === "hour" && !showLiveLogs ? "is-active" : ""}
              aria-pressed={scope === "hour" && !showLiveLogs}
              onClick={() => {
                setScope("hour");
                setShowLiveLogs(false);
              }}
            >
              <Layers size={13} /> Seluruh jam {String(hour).padStart(2, "0")}:00–{String(hour).padStart(2, "0")}:59
            </button>
            <button
              type="button"
              className={showLiveLogs ? "is-active" : ""}
              aria-pressed={showLiveLogs}
              onClick={() => {
                setShowLiveLogs(true);
              }}
            >
              <Activity size={13} /> Log Realtime Terbaru
            </button>
          </div>

          {/* KPI statistics cards */}
          {stats && (
            <div className="raw-detailed-kpis">
              <div className="raw-kpi-card">
                <span>Total Sampel</span>
                <strong>{stats.count.toLocaleString("id-ID")}</strong>
                <small>record sensor</small>
              </div>
              <div className="raw-kpi-card">
                <span>Daya Rata-rata</span>
                <strong>{stats.avgPower.toFixed(1)} W</strong>
                <small>aktif</small>
              </div>
              <div className="raw-kpi-card">
                <span>Daya Puncak</span>
                <strong>{stats.maxPower.toFixed(1)} W</strong>
                <small>maksimum</small>
              </div>
              <div className="raw-kpi-card">
                <span>Tegangan Rata-rata</span>
                <strong>{stats.avgVoltage.toFixed(1)} V</strong>
                <small>RMS</small>
              </div>
              <div className="raw-kpi-card">
                <span>Arus Rata-rata</span>
                <strong>{stats.avgCurrent.toFixed(3)} A</strong>
                <small>beban</small>
              </div>
              <div className="raw-kpi-card">
                <span>Daya Semu</span>
                <strong>{stats.avgApparent.toFixed(1)} VA</strong>
                <small>V × I</small>
              </div>
            </div>
          )}

          {/* Coverage note */}
          {logs?.coverage?.oldest && logs?.coverage?.newest && (
            <p className="panel-note">
              Cakupan log yang diterima:{" "}
              {new Date(logs.coverage.oldest).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
              })}{" "}
              –{" "}
              {new Date(logs.coverage.newest).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
              })}{" "}
              WIB.
            </p>
          )}

          {/* Action tools */}
          <div className="monitor-actions">
            <button
              onClick={() => {
                setPage(0);
                setLogReload((v) => v + 1);
              }}
              disabled={logLoading}
            >
              <RefreshCw size={13} /> Segarkan log
            </button>
            <button onClick={() => setJson((v) => !v)}>
              <FileText size={13} /> {json ? "Tabel sampel" : "JSON sampel"}
            </button>
            <button onClick={copyJson} disabled={!displayLogs.length}>
              <Copy size={13} /> {copied ? "Tersalin!" : "Salin JSON"}
            </button>
            <button onClick={downloadJson} disabled={!displayLogs.length}>
              <Download size={13} /> Unduh sampel JSON
            </button>
            <input
              type="search"
              placeholder="Cari detik / nilai…"
              value={filterTerm}
              onChange={(e) => {
                setFilterTerm(e.target.value);
                setPage(0);
              }}
              style={{
                minHeight: "36px",
                padding: "6px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-code)",
                color: "var(--text-primary)",
                fontSize: "12px",
                maxWidth: "180px",
              }}
            />
          </div>

          {/* Content state */}
          {logLoading ? (
            <p role="status">Memuat data log mentah dari server sensor…</p>
          ) : logError ? (
            <p role="alert" className="sensor-alert">{logError}</p>
          ) : !displayLogs.length ? (
            <div>
              <p role="status">
                Tidak ada log menit ini dalam cakupan terbaru. Ini tidak berarti sensor tidak mengirim data pada menit tersebut.
              </p>

              {logs?.points && logs.points.length > 0 && !showLiveLogs && (
                <div className="raw-available-card">
                  <div className="raw-available-header">
                    <Activity size={16} />
                    <h4>Log Sensor Aktif Tersedia ({logs.points.length.toLocaleString("id-ID")} data)</h4>
                  </div>
                  <p>
                    Sensor PZEM memiliki log telemetri aktif pada rentang waktu{" "}
                    <strong>
                      {time(logs.points[0].createdAt)} – {time(logs.points[logs.points.length - 1].createdAt)} WIB
                    </strong>.
                  </p>
                  <div className="raw-available-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setShowLiveLogs(true)}
                    >
                      <Activity size={14} /> Tampilkan {logs.points.length} Log yang Tersedia
                    </button>
                    {newestLogHour != null && newestLogHour !== hour && (
                      <button
                        type="button"
                        onClick={() => {
                          setHour(newestLogHour);
                          setScope("hour");
                          setMinute(null);
                        }}
                      >
                        <Clock size={14} /> Beralih ke Jam {String(newestLogHour).padStart(2, "0")}:00 WIB
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!logs?.matchesWindow && !showLiveLogs && (
                <details className="backend-sync-details">
                  <summary>
                    <Server size={14} /> Catatan Sinkronisasi Query Historis Server
                  </summary>
                  <div className="backend-sync-body">
                    <p>
                      Endpoint query log historis per tanggal/menit di repository <code data-no-translate="true">BE-TopsGarden/controllers/device/pzemController.js</code> telah diperbarui.
                    </p>
                    <p>
                      Jika Anda telah meng-update backend di server, pastikan proses PM2 telah dimuat ulang di server agar filter jam & tanggal historis aktif:
                    </p>
                    <code data-no-translate="true">
                      <Terminal size={12} style={{ display: "inline", marginRight: "6px" }} />
                      cd ~/BE-TopsGarden && git pull origin main && pm2 restart all
                    </code>
                    <p style={{ marginTop: "4px", fontSize: "11px", color: "var(--text-muted)" }}>
                      Periksa status dengan <code data-no-translate="true">pm2 list</code> atau reload tanpa downtime dengan <code data-no-translate="true">pm2 reload all</code>.
                    </p>
                  </div>
                </details>
              )}
            </div>
          ) : json ? (
            <JsonCodeViewer json={JSON.stringify(displayLogs, null, 2)} />
          ) : (
            <>
              <div className="raw-table raw-color-table">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: "40px" }}>#</th>
                      <th>Timestamp WIB</th>
                      <th className="raw-head-power">Daya (W)</th>
                      <th className="raw-head-voltage">Tegangan (V)</th>
                      <th className="raw-head-energy">Arus (A)</th>
                      <th>PF</th>
                      <th>Frekuensi (Hz)</th>
                      <th>Daya Semu (VA)</th>
                      <th className="raw-head-energy">Meter Kumulatif (kWh)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedLogs.map((p, i) => {
                      const idx = page * pageSize + i + 1;
                      const apparent =
                        p.voltage && p.current ? p.voltage * p.current : undefined;
                      return (
                        <tr key={p.id || i}>
                          <td style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                            {idx}
                          </td>
                          <td>
                            <time dateTime={p.createdAt} title={p.createdAt}>
                              {time(p.createdAt)}
                            </time>
                          </td>
                          <td className="raw-power-value">{number(p.power)}</td>
                          <td className="raw-voltage-value">{number(p.voltage, 1)}</td>
                          <td className="raw-current-value">{number(p.current, 3)}</td>
                          <td>{number(p.pf)}</td>
                          <td>{number(p.frequency, 1)}</td>
                          <td>{apparent ? number(apparent, 1) : "—"}</td>
                          <td className="raw-energy-value">{number(p.energy, 5)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="raw-pagination">
                  <span>
                    Menampilkan {page * pageSize + 1}–
                    {Math.min((page + 1) * pageSize, displayLogs.length)} dari{" "}
                    {displayLogs.length} log
                  </span>
                  <div className="raw-pagination-buttons">
                    <button
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      aria-label="Halaman log sebelumnya"
                    >
                      <ChevronLeft size={14} /> Sebelumnya
                    </button>
                    <span>
                      Halaman {page + 1} / {totalPages}
                    </span>
                    <button
                      disabled={page + 1 >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                      aria-label="Halaman log berikutnya"
                    >
                      Berikutnya <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
