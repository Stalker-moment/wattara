"use client";
import { mergePowerSamples, type PowerSample } from "@/lib/monitorHistory";
import CustomSelect from "./inputs/CustomSelect";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Pause,
  Play,
  RefreshCw,
  Fan,
  Laptop,
  Smartphone,
  Plug,
  Flame,
  Download,
  Upload,
  Trash2,
  X,
} from "lucide-react";
import GroundTruthEvaluator from "./GroundTruthEvaluator";
import {
  clearStoredSignatures,
  loadStoredSignatures,
  parseImportedSignatures,
  removeCalibratedMode,
  saveStoredSignatures,
} from "@/lib/calibrationStorage";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { useChartTheme } from "@/lib/theme";
import { useLanguage, tStatic } from "@/lib/i18n";
import { analyzeRealtimeLoad } from "@/lib/alinNmf";
import {
  DEFAULT_SIGNATURES,
  validSignatures,
  type Signature,
} from "@/lib/loadSolver";
import { KOS_APPLIANCES } from "@/lib/apiConfig";
import type { RealtimeAnalysis } from "@/types/alin";
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
);
const icons = [Fan, Laptop, Smartphone, Plug, Flame];
const labels = {
  estimated: "Terindikasi",
  uncertain: "Ambigu",
  off: "Tidak terindikasi",
  unknown: "Belum dikenali",
  stale: "Data lama",
};
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
export default function RealtimeMonitor() {
  const chartTheme = useChartTheme();
  const { lang } = useLanguage();
  const [data, setData] = useState<RealtimeAnalysis | null>(null);
  const [profiles, setProfiles] = useState<Signature[]>(DEFAULT_SIGNATURES);
  const profilesRef = useRef(profiles);
  const [paused, setPaused] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const [history, setHistory] = useState<PowerSample[]>([]);
  const [seedStatus, setSeedStatus] = useState(
    "Memuat lima log sensor terbaru…",
  );
  const [selected, setSelected] = useState("kipas_angin"),
    [mode, setMode] = useState("Nominal"),
    [capturing, setCapturing] = useState(false),
    [samples, setSamples] = useState<{ p: number; d: number }[]>([]),
    [notice, setNotice] = useState("");
  const captureRef = useRef(false),
    lastTimestamp = useRef(""),
    importInputRef = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      const stored = loadStoredSignatures();
      profilesRef.current = stored.signatures;
      setProfiles(stored.signatures);
      if (stored.error) setNotice(stored.error);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/kos/recent", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error("logs");
        return res.json();
      })
      .then((json) => {
        if (controller.signal.aborted) return;
        const points = mergePowerSamples(
          Array.isArray(json.points) ? json.points : [],
        );
        setHistory((prev) => mergePowerSamples(points, prev));
        setSeedStatus(
          points.length
            ? `${points.length} log awal dari sensor · dilanjutkan secara langsung`
            : "Belum ada log awal · mengikuti pembacaan langsung",
        );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setSeedStatus(
            "Log awal belum tersedia · mengikuti pembacaan langsung",
          );
      });
    return () => controller.abort();
  }, []);
  const fetchData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await fetch("/api/kos/realtime", {
        cache: "no-store",
        signal,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      const t = json.telemetry;
      const analysis = analyzeRealtimeLoad(
        {
          power: t.powerWatt,
          voltage: t.voltageVolt,
          current: t.currentAmpere,
          pf: t.powerFactor,
          frequency: t.frequencyHz,
          energy: t.energyKwh,
          createdAt: json.timestamp,
        },
        profilesRef.current,
      );
      setData(analysis);
      setError("");
      setNow(Date.now());
      if (
        analysis.status === "ONLINE" &&
        json.timestamp !== lastTimestamp.current
      ) {
        lastTimestamp.current = json.timestamp;
        setHistory((prev) =>
          mergePowerSamples(prev, [
            { timestamp: Date.parse(json.timestamp), power: t.powerWatt },
          ]),
        );
        if (captureRef.current)
          setSamples((prev) =>
            [...prev, { p: t.powerWatt, d: t.reactivePowerVAR }].slice(0, 15),
          );
      }
    } catch (e) {
      if (e instanceof Error && e.name !== "AbortError") setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (paused) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      await fetchData(controller.signal);
      if (!controller.signal.aborted) timer = setTimeout(poll, 2000);
    }
    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [paused, fetchData]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const age = data?.timestamp
    ? Math.max(0, Math.floor((now - Date.parse(data.timestamp)) / 1000))
    : 0;
  const live =
    !!data && !error && data.status === "ONLINE" && age < 30 && !paused;
  const t = data?.telemetry,
    fit = data?.inference;
  function saveCalibration() {
    if (samples.length < 15) return;
    const power = median(samples.map((s) => s.p)),
      d = median(samples.map((s) => s.d));
    if (power < 0.5) {
      setNotice(
        "Daya terlalu kecil. Pastikan hanya perangkat target yang menyala.",
      );
      return;
    }
    const spread =
      Math.max(...samples.map((s) => Math.abs(s.p - power))) / power;
    if (spread > 0.25) {
      setNotice(
        "Beban belum stabil. Rekam ulang saat daya stabil, atau pisahkan mode operasinya.",
      );
      return;
    }
    const signature: Signature = {
      applianceId: selected,
      mode: mode.trim() || "Nominal",
      power,
      nonActive: d,
      tolerance: Math.max(0.06, Math.min(0.25, spread + 0.05)),
      calibrated: true,
    };
    const next = [
      ...profiles.filter(
        (s) =>
          s.applianceId !== selected ||
          (s.calibrated && s.mode !== signature.mode),
      ),
      signature,
    ];
    if (!validSignatures(next)) {
      setNotice("Batas 30 profil tercapai atau pembacaan tidak valid.");
      return;
    }
    if (!saveStoredSignatures(next)) {
      setNotice("Penyimpanan browser tidak tersedia.");
      return;
    }
    profilesRef.current = next;
    setProfiles(next);
    captureRef.current = false;
    setCapturing(false);
    setSamples([]);
    setNotice(`Profil ${signature.mode} tersimpan di browser ini.`);
    void fetchData();
  }
  function reset() {
    clearStoredSignatures();
    profilesRef.current = DEFAULT_SIGNATURES;
    setProfiles(DEFAULT_SIGNATURES);
    setNotice("Kembali ke profil nominal.");
    void fetchData();
  }
  function handleDeleteMode(applianceId: string, modeName: string) {
    const next = removeCalibratedMode(profiles, applianceId, modeName);
    if (!saveStoredSignatures(next)) {
      setNotice("Gagal memperbarui profil di browser.");
      return;
    }
    profilesRef.current = next;
    setProfiles(next);
    setNotice(`Mode ${modeName} dihapus.`);
    void fetchData();
  }
  async function handleImportFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const text = await file.text();
    const parsed = parseImportedSignatures(text);
    if (!parsed.ok || !parsed.signatures) {
      setNotice(parsed.error || "File profil tidak valid.");
      return;
    }
    if (!saveStoredSignatures(parsed.signatures)) {
      setNotice("Penyimpanan browser tidak tersedia.");
      return;
    }
    profilesRef.current = parsed.signatures;
    setProfiles(parsed.signatures);
    setNotice(
      `${parsed.signatures.filter((s) => s.calibrated).length} profil kalibrasi berhasil diimpor.`,
    );
    void fetchData();
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(profiles, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "kalibrasi-kos.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  const chartValues = history.map((h) => h.power);
  const chartMin = chartValues.length ? Math.min(...chartValues) : 0;
  const chartMax = chartValues.length ? Math.max(...chartValues) : 0;
  const chartAverage = chartValues.length
    ? chartValues.reduce((a, b) => a + b, 0) / chartValues.length
    : 0;
  const formatTime = (timestamp: number) =>
    new Date(timestamp).toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  const active =
    data?.estimatedAppliances.filter((a) => a.isActive).length || 0;
  return (
    <div className="monitor">
      <div className="monitor-toolbar">
        <div className="sensor-state">
          <i className={live ? "live-dot" : "idle-dot"} />
          <strong>
            {paused
              ? "Pemantauan dijeda"
              : live
                ? "Sensor terhubung"
                : error
                  ? "Koneksi terputus"
                  : data
                    ? "Menunggu data terbaru"
                    : "Menghubungkan sensor"}
          </strong>
          <span>PZEM-004T · interval 2 detik</span>
        </div>
        <div className="monitor-actions">
          <button onClick={() => setPaused((v) => !v)}>
            {paused ? <Play size={14} /> : <Pause size={14} />}{" "}
            {paused ? "Lanjutkan" : "Jeda"}
          </button>
          <button disabled={loading} onClick={() => void fetchData()}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />{" "}
            Segarkan
          </button>
        </div>
      </div>
      {error && (
        <p className="sensor-alert" role="alert">
          {error} · Periksa akses API. Pembacaan lama tidak dianggap sebagai
          status perangkat saat ini.
        </p>
      )}
      <div className="telemetry-grid">
        <section className="power-reading">
          <span className="overline">DAYA TOTAL TERUKUR</span>
          <div>
            {t ? t.powerWatt.toFixed(1) : "—"}
            <small>W</small>
          </div>
          <p>
            {live
              ? "Pembacaan langsung dari sensor"
              : "Menunggu pembacaan sensor yang valid"}
          </p>
        </section>
        <div className="telemetry-details">
          {[
            ["Tegangan", t?.voltageVolt.toFixed(1), "V"],
            ["Arus", t?.currentAmpere.toFixed(3), "A"],
            ["Faktor daya", t?.powerFactor.toFixed(2), "PF"],
            ["Energi meter", t?.energyKwh?.toFixed(3), "kWh"],
          ].map(([label, value, unit]) => (
            <div key={label}>
              <span>{label}</span>
              <strong>
                {value ?? "—"} <small>{unit}</small>
              </strong>
            </div>
          ))}
        </div>
      </div>
      <div className="workspace-grid">
        <section className="panel trace-panel">
          <div className="panel-heading">
            <div>
              <span className="overline">01 / PENGUKURAN</span>
              <h2>Jejak daya</h2>
            </div>
            <span className="muted">{history.length} pembacaan nyata</span>
          </div>
          <div className="trace-stats">
            {[
              ["Terakhir", chartValues.at(-1)],
              ["Rata-rata", history.length ? chartAverage : undefined],
              ["Puncak", history.length ? chartMax : undefined],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <span>{label}</span>
                <strong>
                  {typeof value === "number" ? value.toFixed(1) : "—"}
                  <small> W</small>
                </strong>
              </div>
            ))}
          </div>
          <div className="power-chart">
            {history.length ? (
              <Line
                data={{
                  datasets: [
                    {
                      label: tStatic("Daya terukur (W)", lang),
                      data: history.map((h) => ({
                        x: h.timestamp,
                        y: h.power,
                      })),
                      borderColor: chartTheme.accent,
                      backgroundColor: (context) => {
                        const area = context.chart.chartArea;
                        if (!area) return chartTheme.fill;
                        const gradient = context.chart.ctx.createLinearGradient(
                          0,
                          area.top,
                          0,
                          area.bottom,
                        );
                        gradient.addColorStop(0, chartTheme.accent + "45");
                        gradient.addColorStop(1, chartTheme.accent + "00");
                        return gradient;
                      },
                      fill: true,
                      tension: 0,
                      pointHoverRadius: 6,
                      pointHoverBackgroundColor: chartTheme.accent,
                      pointHoverBorderColor: chartTheme.surface,
                      pointHoverBorderWidth: 3,
                      pointRadius: (context) =>
                        context.dataIndex === history.length - 1
                          ? 4
                          : history.length <= 8
                            ? 2
                            : 0,
                      borderWidth: 2,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  animation: false,
                  interaction: { mode: "nearest", axis: "x", intersect: false },
                  plugins: {
                    legend: { display: false },
                    tooltip: {
                      displayColors: false,
                      backgroundColor: chartTheme.surface,
                      titleColor: chartTheme.text,
                      bodyColor: chartTheme.primary,
                      borderColor: chartTheme.grid,
                      borderWidth: 1,
                      padding: 12,
                      callbacks: {
                        title: (items) =>
                          items.length
                            ? `${formatTime(Number(items[0].parsed.x))} WIB`
                            : "",
                        label: (item) =>
                          `${Number(item.parsed.y).toFixed(1)} W · ${tStatic("daya terukur", lang)}`,
                      },
                    },
                  },
                  scales: {
                    x: {
                      type: "linear",
                      min: history[0]?.timestamp,
                      max:
                        history.length > 1
                          ? history[history.length - 1].timestamp
                          : (history[0]?.timestamp ?? 0) + 2000,
                      grid: { display: false },
                      ticks: {
                        color: chartTheme.text,
                        maxTicksLimit: 3,
                        callback: (value) => formatTime(Number(value)),
                        maxRotation: 0,
                      },
                    },
                    y: {
                      min: Math.max(
                        0,
                        Math.floor(
                          (chartMin -
                            Math.max(5, (chartMax - chartMin) * 0.25)) /
                            5,
                        ) * 5,
                      ),
                      suggestedMax:
                        chartMax + Math.max(5, (chartMax - chartMin) * 0.2),
                      grid: { color: chartTheme.grid },
                      ticks: { color: chartTheme.text },
                      title: {
                        display: true,
                        text: "Watt",
                        color: chartTheme.text,
                      },
                    },
                  },
                }}
              />
            ) : (
              <div className="chart-empty">
                <Activity size={26} />
                <p>Grafik dimulai setelah data sensor diterima.</p>
                <span>Tidak ada data simulasi di monitor ini.</span>
              </div>
            )}
          </div>
          <p className="trace-source">
            {seedStatus} · skala mengikuti rentang daya
          </p>
          <div className="chart-foot">
            <span>
              {data?.timestamp
                ? `Data sensor: ${new Date(data.timestamp).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" })} WIB`
                : "Belum ada pembacaan"}
            </span>
            <span>{data ? `${age} detik lalu` : "—"}</span>
          </div>
        </section>
        <aside className="panel inference-summary">
          <span className="overline">02 / INTERPRETASI</span>
          <h2>
            {!live
              ? "Menunggu sensor"
              : fit?.quality === "ambiguous"
                ? "Beberapa kemungkinan"
                : fit?.quality === "unknown"
                  ? "Beban belum dikenali"
                  : fit?.quality === "idle"
                    ? "Tidak ada beban berarti"
                    : `${active} perangkat terindikasi`}
          </h2>
          <p>
            Estimasi memakai tanda tangan daya dan karakteristik listrik. Status
            ambigu berarti beberapa kombinasi memberi hasil serupa.
          </p>
          <div className="residual">
            <span>Belum teridentifikasi</span>
            <strong>
              {fit ? fit.residualWatt.toFixed(1) : "—"} <small>W</small>
            </strong>
          </div>
          <p className="profile-note">
            {profiles.filter((s) => s.calibrated).length} profil kalibrasi ·{" "}
            {profiles.some((s) => s.calibrated)
              ? "Kalibrasi browser ini"
              : "Masih memakai spesifikasi nominal"}
          </p>
          {!!fit?.alternatives.length && (
            <details>
              <summary>Kombinasi alternatif</summary>
              {fit.alternatives.map((a, i) => (
                <p key={i}>{a}</p>
              ))}
            </details>
          )}
        </aside>
      </div>
      <section className="panel appliance-panel">
        <div className="panel-heading">
          <div>
            <span className="overline">03 / ESTIMASI PERANGKAT</span>
            <h2>Di balik satu sensor</h2>
          </div>
          <span className="muted">
            Daya estimasi, bukan pengukuran per stopkontak
          </span>
        </div>
        <div className="appliance-list">
          {KOS_APPLIANCES.map((app, i) => {
            const state = data?.estimatedAppliances.find(
              (a) => a.id === app.id,
            );
            const Icon = icons[i];
            const status = live ? state?.state : undefined;
            return (
              <div
                key={app.id}
                className={`appliance-row ${status === "estimated" ? "is-estimated" : ""}`}
              >
                <div className="device-icon">
                  <Icon size={21} />
                </div>
                <div className="device-name">
                  <strong>
                    {app.name.replace(
                      "Charger Pompa Galon & Standby",
                      "Pompa galon / standby",
                    )}
                  </strong>
                  <span>
                    {profiles
                      .filter((s) => s.applianceId === app.id)
                      .map((s) => s.mode)
                      .join(" · ")}
                  </span>
                </div>
                <span className={`device-status ${status ?? ""}`}>
                  {status ? labels[status] : "Belum tersedia"}
                </span>
                <strong className="device-watt">
                  {live && state ? state.estimatedWatt.toFixed(1) : "—"}
                  <small> W</small>
                </strong>
              </div>
            );
          })}
        </div>
        <p className="panel-note">
          Pompa / standby ikut diuji sebagai kandidat; tidak lagi dianggap
          selalu menyala. Indikator tidak menyatakan perangkat tercolok saat
          konsumsi di bawah batas sensor.
        </p>
      </section>
      <section id="kalibrasi" className="panel calibration">
        <div>
          <span className="overline">04 / KALIBRASI</span>
          <h2>Kenalkan beban kosmu.</h2>
          <p>
            Lepaskan semua beban lain, lalu nyalakan satu perangkat. Rekam 15
            sampel baru dalam kondisi stabil. Untuk laptop, buat mode “Baterai
            penuh” dan “Mengisi baterai” secara terpisah. Profil tersimpan di
            browser ini dan digunakan di monitor realtime.
          </p>
        </div>
        <div className="calibration-form">
          <label>
            Perangkat
            <CustomSelect
              ariaLabel="Perangkat"
              disabled={capturing}
              value={selected}
              onChange={setSelected}
              options={KOS_APPLIANCES.map((a) => ({
                value: a.id,
                label: a.name,
              }))}
            />
          </label>
          <label>
            Mode operasi
            <input
              aria-label="Mode operasi"
              disabled={capturing}
              value={mode}
              maxLength={80}
              onChange={(e) => setMode(e.target.value)}
              placeholder="Contoh: Baterai penuh"
            />
          </label>
          <div className="calibration-buttons">
            {capturing ? (
              <>
                <button
                  onClick={() => {
                    captureRef.current = false;
                    setCapturing(false);
                    setSamples([]);
                  }}
                >
                  Batalkan
                </button>
                <button
                  className="accent-button"
                  disabled={samples.length < 15}
                  onClick={saveCalibration}
                >
                  {samples.length < 15
                    ? `Merekam ${samples.length}/15`
                    : "Simpan profil"}
                </button>
              </>
            ) : (
              <button
                className="accent-button"
                disabled={!live}
                onClick={() => {
                  captureRef.current = true;
                  setCapturing(true);
                  setSamples([]);
                  setNotice("");
                }}
              >
                Rekam perangkat ini
              </button>
            )}
            <button onClick={download} title="Unduh profil kalibrasi">
              <Download size={15} /> Ekspor
            </button>
            <button
              type="button"
              disabled={capturing}
              onClick={() => importInputRef.current?.click()}
              title="Impor profil kalibrasi JSON"
            >
              <Upload size={15} /> Impor
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              style={{ display: "none" }}
              aria-label="Impor file profil kalibrasi JSON"
            />
            <button
              onClick={reset}
              disabled={capturing}
              title="Hapus kalibrasi"
            >
              <Trash2 size={15} /> Reset
            </button>
          </div>
          {profiles.some((s) => s.calibrated) && (
            <div className="calibrated-mode-list" aria-label="Daftar mode terkalibrasi">
              {profiles
                .filter((s) => s.calibrated)
                .map((s) => {
                  const appName =
                    KOS_APPLIANCES.find((a) => a.id === s.applianceId)?.name ??
                    s.applianceId;
                  return (
                    <span
                      key={`${s.applianceId}:${s.mode}`}
                      className="calibrated-mode-chip"
                    >
                      <strong>{appName}</strong> · {s.mode} (
                      {s.power.toFixed(1)} W)
                      <button
                        type="button"
                        aria-label={`Hapus profil ${appName} ${s.mode}`}
                        onClick={() => handleDeleteMode(s.applianceId, s.mode)}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  );
                })}
            </div>
          )}
          {notice && (
            <p role="status" className="calibration-notice">
              {notice}
            </p>
          )}
        </div>
      </section>
      <GroundTruthEvaluator live={live} data={data} />
    </div>
  );
}
