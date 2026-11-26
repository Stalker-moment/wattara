"use client";
import RawDataDetailed from "./RawDataDetailed";
import TimeRangePicker, { type HourRange } from "./inputs/TimeRangePicker";
import JsonCodeViewer from "./JsonCodeViewer";
import CustomSelect from "./inputs/CustomSelect";
import CustomDatePicker from "./inputs/CustomDatePicker";
import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  Download,
  RefreshCw,
  Clock,
  Zap,
  Gauge,
  Activity,
  BatteryCharging,
} from "lucide-react";
import type { DisaggregationResult } from "@/types/alin";
export default function RawDataViewer({
  data: propData,
}: {
  data?: DisaggregationResult | null;
}) {
  const [loaded, setLoaded] = useState<DisaggregationResult | null>(null);
  const [date, setDate] = useState("2026-11-09"),
    [reload, setReload] = useState(0),
    [view, setView] = useState("table"),
    [range, setRange] = useState<HourRange>([0, 23]);
  const [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [notice, setNotice] = useState("");
  const sourceData = propData ?? loaded;
  const [currents, setCurrents] = useState<{
    date: string;
    source: DisaggregationResult;
    reload: number;
    failed?: boolean;
    values: {
      hour: number;
      current: number | null;
      count: number;
      complete: boolean;
      source?: "raw-logs" | "minutely-aggregate";
    }[];
  } | null>(null);
  const missingHours = (sourceData?.points ?? [])
    .filter(
      (p) =>
        p.actualCurrentAvailable === false ||
        (p.actualCurrentAvailable !== true &&
          p.actualPower > 0 &&
          p.actualCurrent === 0),
    )
    .map((p) => Number(p.label.slice(0, 2)))
    .filter(Number.isInteger);
  const currentReady =
    currents?.source === sourceData &&
    currents?.date === date &&
    currents?.reload === reload;
  const data = useMemo(() => {
    if (!sourceData || !currentReady || !currents) return sourceData;
    return {
      ...sourceData,
      points: sourceData.points.map((p) => {
        if (p.actualCurrentAvailable === true || p.actualCurrent > 0) return p;
        const value = currents.values.find(
          (v) => v.hour === Number(p.label.slice(0, 2)),
        );
        return value?.current != null
          ? {
              ...p,
              actualCurrent: value.current,
              actualCurrentAvailable: true,
              currentSource:
                value.source === "minutely-aggregate"
                  ? ("minutely-aggregate" as const)
                  : ("raw-logs" as const),
              currentSampleCount: value.count,
              currentCoverageComplete: value.complete,
            }
          : p;
      }),
    };
  }, [sourceData, currentReady, currents]);
  const hoursKey = missingHours.join(",");
  useEffect(() => {
    if (!sourceData || !hoursKey) return;
    const controller = new AbortController();
    fetch(
      `/api/kos/current?date=${date}&hours=${hoursKey}${reload ? "&refresh=1" : ""}`,
      { signal: controller.signal },
    )
      .then(async (res) => {
        if (!res.ok) throw new Error("Arus tidak tersedia");
        return res.json();
      })
      .then((json) => {
        if (!controller.signal.aborted)
          setCurrents({
            date,
            source: sourceData,
            reload,
            values: json.points ?? [],
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCurrents({
            date,
            source: sourceData,
            reload,
            failed: true,
            values: [],
          });
      });
    return () => controller.abort();
  }, [sourceData, date, hoursKey, reload]);
  useEffect(() => {
    if (propData) return;
    const controller = new AbortController();
    fetch(`/api/kos/disaggregation?granularity=hourly&date=${date}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`API HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (controller.signal.aborted) return;
        setLoaded(json);
        setError("");
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [date, reload, propData]);
  const json = useMemo(() => JSON.stringify(data ?? {}, null, 2), [data]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      setNotice("JSON disalin.");
    } catch {
      setNotice("Clipboard tidak tersedia; gunakan unduhan JSON.");
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `sensor-kos-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  const points = (data?.points ?? []).filter((p) => {
    const hour = Number(p.label.match(/^(\d{1,2}):/)?.[1]);
    return Number.isFinite(hour) && hour >= range[0] && hour <= range[1];
  });
  const peakPower = Math.max(1, ...points.map((p) => p.actualPower));
  const validCurrentPoints = points.filter(
    (p) =>
      p.actualCurrentAvailable === true ||
      (p.actualCurrentAvailable !== false &&
        (p.actualCurrent > 0 || p.actualPower === 0)),
  );
  const avgCurrentVisible = validCurrentPoints.length
    ? validCurrentPoints.reduce((sum, p) => sum + p.actualCurrent, 0) /
      validCurrentPoints.length
    : null;
  return (
    <section className="panel raw-viewer">
      <div className="panel-heading">
        <div>
          <span className="overline">AUDIT / SENSOR</span>
          <h2>Pengukuran dan hasil model</h2>
        </div>
        <div className="monitor-actions">
          <button onClick={copy} disabled={!data}>
            <Copy size={14} /> Salin JSON
          </button>
          <button onClick={download} disabled={!data}>
            <Download size={14} /> Unduh
          </button>
        </div>
      </div>
      <p className="panel-note raw-data-note">
        Tabel berisi agregat sensor per jam. JSON menyertakan estimasi model dan
        residual; identitas perangkat tidak ditentukan dari rata-rata per jam.
        Nilai S, D, dan PF dalam hasil model dapat merupakan nilai turunan.
      </p>
      {!!missingHours.length && (
        <p className="panel-note" role="status">
          {!currentReady
            ? "Memeriksa arus dari log sensor…"
            : currents?.failed
              ? "Gagal mengambil log arus. Tekan Segarkan untuk mencoba lagi."
              : !currents?.values.some((value) => value.current != null)
                ? `Arus untuk ${date} tidak ditemukan dalam log yang dikembalikan server. Pemuatan selesai, tetapi data arus tanggal ini tidak tersedia sehingga kolom tetap —. Backend perlu menyediakan avgCurrent atau log historis pada tanggal tersebut.`
                : `Arus ditemukan untuk ${currents.values.filter((value) => value.current != null).length} dari ${missingHours.length} jam yang diperiksa. Jam tanpa sampel tetap —. Nilai mengikuti rata-rata sampel asli yang tersedia, dengan cakupan yang dapat terbatas.`}
        </p>
      )}
      <div className="raw-controls">
        <label>
          Tanggal
          <CustomDatePicker
            ariaLabel="Tanggal data"
            value={date}
            onChange={(value) => {
              setDate(value);
              setLoading(true);
            }}
          />
        </label>
        <label>
          Tampilan
          <CustomSelect
            ariaLabel="Tampilan data"
            value={view}
            onChange={setView}
            options={[
              { value: "table", label: "Tabel sensor" },
              { value: "json", label: "JSON lengkap" },
              { value: "detailed", label: "Detailed · menit & sampel" },
            ]}
          />
        </label>
        <div className="raw-control-field">
          <span>Rentang waktu</span>
          <TimeRangePicker value={range} onChange={setRange} />
        </div>
        <button
          onClick={() => {
            setLoading(true);
            setReload((r) => r + 1);
          }}
          disabled={loading}
        >
          <RefreshCw size={14} /> {loading ? "Memuat…" : "Segarkan"}
        </button>
      </div>
      {error && (
        <p role="alert" className="sensor-alert">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="panel-note">
          {notice}
        </p>
      )}
      {view === "detailed" ? (
        <RawDataDetailed key={`${date}:${reload}`} date={date} range={range} />
      ) : (
        <>
          <div className="raw-data-summary">
            <span>
              <i className="raw-legend-power" />
              Daya{" "}
              <strong>
                {points.length
                  ? Math.max(...points.map((p) => p.actualPower)).toFixed(1)
                  : "—"}{" "}
                W
              </strong>
              <small>puncak pada baris ditampilkan</small>
            </span>
            <span>
              <i className="raw-legend-energy" />
              Energi{" "}
              <strong>
                {points.reduce((sum, p) => sum + p.usageKwh, 0).toFixed(4)} kWh
              </strong>
              <small>jumlah pada baris ditampilkan</small>
            </span>
            <span>
              <i className="raw-legend-current" />
              Avg. Arus{" "}
              <strong>
                {avgCurrentVisible != null
                  ? `${avgCurrentVisible.toFixed(3)} A`
                  : !currentReady && missingHours.length
                    ? "Memuat…"
                    : "—"}
              </strong>
              <small>rata-rata arus baris ditampilkan</small>
            </span>
            <span>
              <i className="raw-legend-voltage" />
              Data <strong>{points.length} baris</strong>
              <small>
                {range[0] !== 0 || range[1] !== 23
                  ? "hasil filter waktu"
                  : "rentang sensor terpilih"}
              </small>
            </span>
          </div>
          {view === "json" ? (
            <JsonCodeViewer key={date} json={json} />
          ) : (
            <div className="raw-table raw-color-table">
              <table>
                <thead>
                  <tr>
                    {[
                      {
                        label: "Waktu",
                        Icon: Clock,
                        className: "raw-head-time",
                      },
                      {
                        label: "Daya (W)",
                        Icon: Zap,
                        className: "raw-head-power",
                      },
                      {
                        label: "Tegangan (V)",
                        Icon: Gauge,
                        className: "raw-head-voltage",
                      },
                      {
                        label: "Avg. Arus (A)",
                        Icon: Activity,
                        className: "raw-head-current",
                      },
                      {
                        label: "Energi (kWh)",
                        Icon: BatteryCharging,
                        className: "raw-head-energy",
                      },
                    ].map(({ label, Icon, className }) => (
                      <th key={label} className={className}>
                        <span>
                          <Icon size={12} />
                          {label}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {points.map((p, i) => (
                    <tr key={i}>
                      <td className="raw-time-value">
                        <span>{p.label}</span>
                      </td>
                      <td className="raw-power-value">
                        <span
                          style={{
                            backgroundSize: `${Math.max(0, Math.min(100, (p.actualPower / peakPower) * 100))}% 100%`,
                          }}
                        >
                          {p.actualPower.toFixed(2)}
                        </span>
                      </td>
                      <td className="raw-voltage-value">
                        {p.actualVoltage > 0 ? p.actualVoltage.toFixed(1) : "—"}
                      </td>
                      <td
                        className="raw-current-value"
                        title={
                          p.actualCurrentAvailable === false ||
                          (p.actualCurrentAvailable !== true &&
                            p.actualPower > 0 &&
                            p.actualCurrent === 0)
                            ? "Arus tidak tersedia pada agregat dan log sensor"
                            : p.currentSource === "minutely-aggregate"
                              ? `Rata-rata ${p.currentSampleCount} sampel arus asli (agregat per menit)`
                              : p.currentSource === "raw-logs"
                                ? `Rata-rata ${p.currentSampleCount} sampel arus asli${p.currentCoverageComplete ? "" : " · cakupan log terbatas"}`
                                : "Arus dari agregat API"
                        }
                      >
                        {p.actualCurrentAvailable === false ||
                        (p.actualCurrentAvailable !== true &&
                          p.actualPower > 0 &&
                          p.actualCurrent === 0)
                          ? !currentReady && missingHours.length
                            ? "Memuat…"
                            : "—"
                          : p.actualCurrent.toFixed(3)}
                      </td>
                      <td className="raw-energy-value">
                        <span>{p.usageKwh.toFixed(5)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!points.length && (
                <p className="panel-note">
                  {loading
                    ? "Menunggu data sensor…"
                    : "Tidak ada pembacaan untuk ditampilkan."}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
