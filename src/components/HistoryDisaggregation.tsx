"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Download,
  RefreshCw,
  Film,
  SlidersHorizontal,
  Sparkles,
  HardDrive,
} from "lucide-react";
import CustomSelect from "./inputs/CustomSelect";
import CustomDatePicker from "./inputs/CustomDatePicker";
import HistoryRangeNavigator from "./HistoryRangeNavigator";
import HistoryVisualizations from "./HistoryVisualizations";
import {
  jakartaDate,
  type Granularity,
  type HistoryNavigationRange,
} from "@/lib/historyData";
import { PLN_RATE_PER_KWH } from "@/lib/apiConfig";
import { reanalyzeDisaggregationResult } from "@/lib/alinNmf";
import { loadStoredSignatures } from "@/lib/calibrationStorage";
import {
  buildDemoSnapshotResult,
  DEMO_SNAPSHOT_DATE,
} from "@/lib/demoSnapshot";
import type { Signature } from "@/lib/loadSolver";
import type { DisaggregationResult, DisaggregatedPoint } from "@/types/alin";
const resolutions: { id: Granularity; label: string; hint: string }[] = [
  {
    id: "minutely",
    label: "Menit",
    hint: "Pola sehari penuh atau rincian satu jam",
  },
  { id: "hourly", label: "Jam", hint: "Ringkasan satu hari" },
  { id: "daily", label: "Hari", hint: "Ringkasan satu bulan" },
  { id: "monthly", label: "Bulan", hint: "Ringkasan satu tahun" },
  { id: "yearly", label: "Tahun", hint: "Riwayat lintas tahun" },
];
const HistoryPlayback = dynamic(() => import("./HistoryPlayback"), {
  ssr: false,
  loading: () => (
    <div className="panel history-loading">Menyiapkan animasi perhitungan…</div>
  ),
});
type Selection = HistoryNavigationRange;
const clientCache = new Map<
  string,
  { data: DisaggregationResult; expires: number }
>();
const number = (value: number, digits = 3) =>
  value.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const rupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
function urlFor(s: Selection) {
  const q = new URLSearchParams({ granularity: s.granularity });
  if (s.granularity === "minutely" || s.granularity === "hourly")
    q.set("date", s.date);
  if (s.granularity === "minutely" && s.hour !== "all")
    q.set("hour", String(s.hour));
  if (s.granularity === "daily" || s.granularity === "monthly")
    q.set("year", String(s.year));
  if (s.granularity === "daily") q.set("month", String(s.month));
  return `/api/kos/disaggregation?${q}`;
}
export default function HistoryDisaggregation({
  onDataLoaded,
}: {
  onDataLoaded?: (data: DisaggregationResult) => void;
}) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [calendarYear, setCalendarYear] = useState(0);
  const [showAnimation, setShowAnimation] = useState(false);
  const [result, setResult] = useState<{
    url: string;
    data: DisaggregationResult;
  } | null>(null);
  const [pending, setPending] = useState<string | null>(null),
    [failure, setFailure] = useState<{ url: string; message: string } | null>(
      null,
    );
  const [reload, setReload] = useState(0),
    [page, setPage] = useState(0),
    [source, setSource] = useState("server");
  const [storedProfiles, setStoredProfiles] = useState<{
    signatures: Signature[];
    hasCalibrated: boolean;
  }>({ signatures: [], hasCalibrated: false });
  const [useCalibrated, setUseCalibrated] = useState(false);
  const [temporalSmoothing, setTemporalSmoothing] = useState(false);
  const [offlineDemo, setOfflineDemo] = useState(false);
  const onLoaded = useRef(onDataLoaded);
  useEffect(() => {
    onLoaded.current = onDataLoaded;
  }, [onDataLoaded]);
  useEffect(() => {
    const timer = setTimeout(() => {
      const date = jakartaDate();
      setCalendarYear(Number(date.slice(0, 4)));
      setSelection({
        date,
        year: Number(date.slice(0, 4)),
        month: Number(date.slice(5, 7)),
        hour: "all",
        granularity: "minutely",
      });
      const stored = loadStoredSignatures();
      setStoredProfiles({
        signatures: stored.signatures,
        hasCalibrated: stored.hasCalibrated,
      });
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  const url = selection ? urlFor(selection) : "";
  const previousReload = useRef(reload);
  useEffect(() => {
    if (!url || offlineDemo) return;
    const controller = new AbortController();
    const forced = previousReload.current !== reload;
    previousReload.current = reload;
    const timer = setTimeout(async () => {
      const hit = clientCache.get(url);
      if (!forced && hit && hit.expires > Date.now()) {
        setResult({ url, data: hit.data });
        setFailure(null);
        setSource("cache");
        setPending(null);
        onLoaded.current?.(hit.data);
        return;
      }
      setPending(url);
      setFailure(null);
      try {
        const res = await fetch(forced ? `${url}&refresh=1` : url, {
          signal: controller.signal,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
        if (controller.signal.aborted) return;
        const data = json as DisaggregationResult;
        if (clientCache.size >= 32)
          clientCache.delete(clientCache.keys().next().value!);
        clientCache.set(url, { data, expires: Date.now() + 30000 });
        setResult({ url, data });
        setSource("server");
        onLoaded.current?.(data);
      } catch (error) {
        if (!controller.signal.aborted)
          setFailure({
            url,
            message:
              error instanceof Error ? error.message : "Gagal memuat riwayat.",
          });
      } finally {
        if (!controller.signal.aborted) setPending(null);
      }
    }, 100);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, reload, offlineDemo]);
  const offlineData = useMemo(() => {
    if (!offlineDemo || !selection) return null;
    const gran = selection.granularity === "hourly" ? "hourly" : "minutely";
    const hour = gran === "minutely" ? selection.hour : "all";
    return buildDemoSnapshotResult(gran, hour, {
      signatures:
        useCalibrated && storedProfiles.hasCalibrated
          ? storedProfiles.signatures
          : undefined,
      temporalSmoothing,
    });
  }, [
    offlineDemo,
    selection,
    useCalibrated,
    storedProfiles,
    temporalSmoothing,
  ]);
  const currentData = offlineDemo
    ? offlineData
    : result?.url === url
      ? result.data
      : null;
  const error = offlineDemo ? "" : failure?.url === url ? failure.message : "";
  const loading = !offlineDemo && !!url && !error && (pending === url || !currentData);
  const keepCanvas =
    loading &&
    selection?.granularity === "minutely" &&
    typeof selection.hour === "number" &&
    result?.data.metadata.granularity === "minutely";
  const rawData = currentData ?? (keepCanvas ? result?.data : null);
  const activeSignatures =
    useCalibrated && storedProfiles.hasCalibrated
      ? storedProfiles.signatures
      : undefined;
  const data = useMemo(() => {
    if (!rawData) return null;
    if (offlineDemo) return rawData;
    if (
      rawData.metadata.granularity === "minutely" &&
      (activeSignatures || temporalSmoothing)
    ) {
      return reanalyzeDisaggregationResult(rawData, {
        signatures: activeSignatures,
        temporalSmoothing,
      });
    }
    return rawData;
  }, [rawData, offlineDemo, activeSignatures, temporalSmoothing]);
  const showingPrevious = !offlineDemo && !!data && result?.url !== url;
  const minute = selection?.granularity === "minutely";
  const resolution = resolutions.find((r) => r.id === selection?.granularity);
  const stats = useMemo(() => {
    const points = data?.points ?? [];
    const consuming = points.filter((p) => p.usageKwh > 0);
    const peak = points.reduce<DisaggregatedPoint | null>(
      (best, p) => (!best || p.usageKwh > best.usageKwh ? p : best),
      null,
    );

    return {
      points,
      consuming: consuming.length,
      peak,
    };
  }, [data]);
  function choose(next: Partial<Selection>) {
    if (
      offlineDemo &&
      next.granularity &&
      !["minutely", "hourly"].includes(next.granularity)
    ) {
      setOfflineDemo(false);
    }
    if (offlineDemo && next.date && next.date !== DEMO_SNAPSHOT_DATE) {
      setOfflineDemo(false);
    }
    setSelection((s) => (s ? { ...s, ...next } : s));
    setPage(0);
  }
  function openOfflineSnapshot() {
    setOfflineDemo(true);
    setSelection({
      date: DEMO_SNAPSHOT_DATE,
      year: Number(DEMO_SNAPSHOT_DATE.slice(0, 4)),
      month: Number(DEMO_SNAPSHOT_DATE.slice(5, 7)),
      hour: "all",
      granularity: "minutely",
    });
    setPage(0);
  }
  function drill(point: DisaggregatedPoint) {
    if (!selection || !point.periodKey) return;
    const key = point.periodKey;
    if (selection.granularity === "yearly")
      choose({ granularity: "monthly", year: Number(key.slice(0, 4)) });
    if (selection.granularity === "monthly")
      choose({
        granularity: "daily",
        year: Number(key.slice(0, 4)),
        month: Number(key.slice(5, 7)),
      });
    if (selection.granularity === "daily")
      choose({ granularity: "hourly", date: key.slice(0, 10) });
    if (selection.granularity === "hourly")
      choose({
        granularity: "minutely",
        date: key.slice(0, 10),
        hour: Number(key.slice(11, 13)),
      });
  }
  function download() {
    if (!data) return;
    const objectUrl = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `riwayat-${selection?.granularity}-${selection?.date}.json`;
    link.click();
    URL.revokeObjectURL(objectUrl);
  }
  const yearNow = calendarYear;
  const pages = Math.ceil(stats.points.length / 12),
    rows = stats.points.slice(page * 12, (page + 1) * 12);
  return (
    <div className="history-workspace">
      <section
        className="panel history-controls"
        aria-label="Pengaturan riwayat"
      >
        <div className="history-tabs" role="group" aria-label="Resolusi waktu">
          {resolutions.map((r) => (
            <button
              key={r.id}
              aria-pressed={selection?.granularity === r.id}
              onClick={() => choose({ granularity: r.id })}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div className="history-filter-row">
          <div className="history-fields">
            {selection && (selection.granularity === "hourly" || minute) && (
              <label>
                <span>
                  <CalendarDays size={13} /> Tanggal
                </span>
                <CustomDatePicker
                  ariaLabel="Tanggal riwayat"
                  value={selection.date}
                  onChange={(date) => choose({ date })}
                />
              </label>
            )}
            {minute && selection && (
              <label>
                <span>
                  <Clock size={13} /> Cakupan tampilan
                </span>
                <CustomSelect
                  ariaLabel="Jam riwayat"
                  value={String(selection.hour)}
                  onChange={(hour) =>
                    choose({ hour: hour === "all" ? "all" : Number(hour) })
                  }
                  options={[
                    {
                      value: "all",
                      label: "Sehari penuh",
                      description: "00:00–23:59 · semua menit",
                    },
                    ...Array.from({ length: 24 }, (_, hour) => ({
                      value: String(hour),
                      label: `${String(hour).padStart(2, "0")}:00–${String(hour).padStart(2, "0")}:59`,
                    })),
                  ]}
                />
              </label>
            )}
            {selection?.granularity === "daily" && (
              <label>
                <span>
                  <CalendarDays size={13} /> Bulan pengamatan
                </span>
                <CustomDatePicker
                  ariaLabel="Bulan riwayat"
                  mode="month"
                  value={`${selection.year}-${String(selection.month).padStart(2, "0")}`}
                  onChange={(value) => {
                    const [year, month] = value.split("-").map(Number);
                    choose({ year, month });
                  }}
                />
              </label>
            )}
            {selection?.granularity === "monthly" && (
              <label>
                <span>
                  <CalendarDays size={13} /> Tahun pengamatan
                </span>
                <CustomSelect
                  ariaLabel="Tahun riwayat"
                  value={String(selection.year)}
                  onChange={(year) => choose({ year: Number(year) })}
                  options={Array.from(
                    new Set([
                      selection.year,
                      ...Array.from({ length: 11 }, (_, i) => yearNow - i),
                    ]),
                  )
                    .sort((a, b) => b - a)
                    .map((year) => ({
                      value: String(year),
                      label: String(year),
                    }))}
                />
              </label>
            )}
            {selection?.granularity === "yearly" && (
              <p className="history-range-hint">
                Lima tahun terakhir yang disediakan server sensor.
              </p>
            )}
          </div>
          <div className="monitor-actions">
            <button
              type="button"
              className={offlineDemo ? "is-active-demo" : ""}
              onClick={() =>
                offlineDemo ? setOfflineDemo(false) : openOfflineSnapshot()
              }
              title="Muat rekaman data asli 13 Nov 2026 (24 jam, termasuk sesi setrika) secara offline"
            >
              <HardDrive size={14} />{" "}
              {offlineDemo ? "Kembali ke API" : "Snapshot 13 Nov"}
            </button>
            <button
              disabled={loading || !selection || offlineDemo}
              onClick={() => setReload((r) => r + 1)}
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />{" "}
              Segarkan
            </button>
            <button disabled={!data || loading} onClick={download}>
              <Download size={14} /> JSON
            </button>
          </div>
        </div>
        {minute && (
          <div
            className="history-solver-options"
            role="group"
            aria-label="Opsi pemrosesan solver riwayat"
          >
            <button
              type="button"
              aria-pressed={useCalibrated && storedProfiles.hasCalibrated}
              disabled={!storedProfiles.hasCalibrated}
              onClick={() => setUseCalibrated((v) => !v)}
              title={
                storedProfiles.hasCalibrated
                  ? "Terapkan profil kalibrasi browser pada data menit ini tanpa memuat ulang API"
                  : "Belum ada profil kalibrasi di browser; buat terlebih dahulu di halaman Monitor"
              }
            >
              <SlidersHorizontal size={13} />
              <span>
                {storedProfiles.hasCalibrated
                  ? `Profil kalibrasi (${storedProfiles.signatures.filter((s) => s.calibrated).length})`
                  : "Profil kalibrasi (belum ada)"}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={temporalSmoothing}
              onClick={() => setTemporalSmoothing((v) => !v)}
              title="Regularisasi kontinuitas antar-menit untuk mengurangi fluktuasi siklus termostat 1 menit"
            >
              <Sparkles size={13} />
              <span>Haluskan transisi (temporal)</span>
            </button>
          </div>
        )}
        <p className="history-filter-hint">
          {resolution?.hint ?? "Menyiapkan rentang waktu"}
          {minute
            ? selection?.hour === "all"
              ? " · Semua menit digabung dalam satu grafik. Total dan proporsi memakai seluruh hari."
              : " · Tampilan diperbesar untuk jam terpilih. Pilih Sehari penuh untuk kembali ke keseluruhan."
            : " · Buka rincian interval untuk menelusuri data yang lebih rapat."}
        </p>
      </section>
      {loading && (
        <div className="history-loading" role="status">
          <RefreshCw size={16} className="animate-spin" />
          <div>
            <strong>
              {minute && selection?.hour === "all"
                ? "Memuat analisis sehari penuh…"
                : `Memuat ${resolution?.label.toLowerCase()}…`}
            </strong>
            <span>
              {selection?.granularity === "monthly" ||
              selection?.granularity === "yearly"
                ? "Server sedang merangkum periode panjang. Hasil yang selesai akan disimpan sementara agar cepat saat dibuka kembali."
                : minute && selection?.hour === "all"
                  ? "Menggabungkan 24 jam data sensor. Hasil lengkap disimpan sementara; kamu tetap bisa mengganti rentang."
                  : "Mengambil satu rentang sensor. Kamu tetap bisa mengganti periode."}
            </span>
          </div>
        </div>
      )}
      {error && (
        <div className="sensor-alert" role="alert">
          <strong>Riwayat belum dapat dimuat.</strong>
          <p>{error}</p>
          <div className="history-error-actions">
            <button
              className="text-link"
              onClick={() => setReload((r) => r + 1)}
            >
              Coba lagi <ArrowRight size={13} />
            </button>
            <button
              type="button"
              className="text-link"
              onClick={openOfflineSnapshot}
            >
              Buka Snapshot Rekaman 13 Nov (Offline) <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
      {data && (
        <>
          <div className="history-result-heading">
            <div>
              <span className="overline">
                {minute ? "ANALISIS PER MENIT" : "RINGKASAN ENERGI"}
              </span>
              <h2>{data.metadata.timeframeLabel}</h2>
            </div>
            <span className="history-source">
              <Check size={12} />
              {offlineDemo
                ? "Snapshot lokal 13 Nov"
                : source === "cache"
                  ? "Dari cache sementara"
                  : "Data sensor dimuat"}{" "}
              · {data.points.length} titik ·{" "}
              {new Date(data.metadata.generatedAt).toLocaleTimeString("id-ID", {
                timeZone: "Asia/Jakarta",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              WIB
            </span>
          </div>
          <div className="history-animation-callout">
            <div>
              <Film size={19} />
              <span>
                <strong>Lihat bagaimana angka ini dihitung.</strong>
                <small>
                  Putar rumus langkah demi langkah dengan data dari rentang ini.
                </small>
              </span>
            </div>
            <button
              className="btn-ghost"
              disabled={loading || !data.points.length}
              onClick={() => setShowAnimation((v) => !v)}
            >
              {showAnimation ? "Sembunyikan animasi" : "Animasi perhitungan"}
            </button>
          </div>
          {showAnimation && (
            <HistoryPlayback
              key={`${offlineDemo ? "offline" : result?.url}:${data.metadata.generatedAt}:${useCalibrated ? "cal" : "nom"}:${temporalSmoothing ? "tmp" : "raw"}`}
              data={data}
              signatures={activeSignatures}
              onClose={() => setShowAnimation(false)}
            />
          )}
          <div className="history-metrics">
            <section>
              <span>Total energi terukur</span>
              <strong data-testid="history-total">
                {number(data.metadata.totalEnergyMeasuredKwh)}{" "}
                <small>kWh</small>
              </strong>
              <p>Jumlah energi pada rentang ini</p>
            </section>
            <section>
              <span>Estimasi biaya</span>
              <strong>{rupiah(data.metadata.estimatedCostIdr)}</strong>
              <p>Tarif {rupiah(PLN_RATE_PER_KWH)} / kWh</p>
            </section>
            <section>
              <span>Interval paling banyak memakai energi</span>
              <strong>
                {number(stats.peak?.usageKwh ?? 0)} <small>kWh</small>
              </strong>
              <p>
                {stats.peak?.label ?? "—"}
                {stats.peak &&
                  stats.peak.usageKwh > 0 &&
                  selection?.granularity !== "minutely" && (
                    <button
                      className="text-link"
                      onClick={() => drill(stats.peak!)}
                    >
                      Buka rincian <ArrowRight size={11} />
                    </button>
                  )}
              </p>
            </section>
            <section>
              <span>
                {minute
                  ? "Energi teralokasi model"
                  : "Interval dengan konsumsi"}
              </span>
              <strong>
                {minute
                  ? `${number(data.metadata.reconstructionAccuracyPct, 1)}%`
                  : `${stats.consuming} / ${stats.points.length}`}
              </strong>
              <p>
                {minute
                  ? "Bukan akurasi identitas perangkat"
                  : "Berdasarkan energi lebih dari nol"}
              </p>
            </section>
          </div>
          {showingPrevious && (
            <p className="history-range-updating" role="status">
              <RefreshCw size={13} className="animate-spin" />
              Rentang baru sedang dimuat. Grafik masih menampilkan{" "}
              {data.metadata.timeframeLabel}.
            </p>
          )}
          <HistoryVisualizations
            data={data}
            rangeNavigation={
              selection ? (
                <HistoryRangeNavigator
                  range={selection}
                  loading={loading}
                  onChange={(next) => {
                    setSelection(next);
                    setPage(0);
                  }}
                />
              ) : undefined
            }
          />
          <section className="panel history-table-panel">
            <div className="panel-heading">
              <div>
                <span className="overline">TELUSURI DATA</span>
                <h2>Rincian interval</h2>
              </div>
              <span className="muted">
                {stats.points.length} baris · 12 per halaman
              </span>
            </div>
            <div className="history-table interval-color-table">
              <table>
                <thead>
                  <tr>
                    <th>Interval</th>
                    <th>Energi (kWh)</th>
                    <th>Biaya estimasi</th>
                    <th>Porsi energi</th>
                    {minute && <th>Daya rata-rata (W)</th>}
                    <th>{minute ? "Sampel sensor" : "Rincian"}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((point, i) => (
                    <tr key={point.periodKey ?? i}>
                      <td>
                        <span className="interval-time">{point.label}</span>
                      </td>
                      <td>
                        <span className="interval-energy">
                          {number(point.usageKwh, 5)}
                        </span>
                      </td>
                      <td className="interval-cost">
                        {rupiah(point.usageKwh * PLN_RATE_PER_KWH)}
                      </td>
                      <td className="interval-share">
                        {number(
                          data.metadata.totalEnergyMeasuredKwh
                            ? (point.usageKwh /
                                data.metadata.totalEnergyMeasuredKwh) *
                                100
                            : 0,
                          1,
                        )}
                        %
                      </td>
                      {minute && (
                        <td className="interval-power">
                          {number(point.actualPower, 1)}
                        </td>
                      )}
                      <td>
                        {minute ? (
                          (point.sampleCount ?? "—")
                        ) : (
                          <button
                            className="history-drill"
                            disabled={!point.periodKey}
                            aria-label={`Buka rincian ${point.label}`}
                            onClick={() => drill(point)}
                          >
                            Buka <ArrowDown size={12} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="history-pagination">
              <span>
                {Math.min(page * 12 + 1, stats.points.length)}–
                {Math.min((page + 1) * 12, stats.points.length)} dari{" "}
                {stats.points.length}
              </span>
              <div>
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Sebelumnya
                </button>
                <span>
                  {page + 1} / {Math.max(1, pages)}
                </span>
                <button
                  disabled={page + 1 >= pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
