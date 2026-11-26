"use client";
import { memo, useEffect, useMemo, useState } from "react";
import katex from "katex";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  X,
  Film,
  Eye,
} from "lucide-react";
import CustomSelect from "./inputs/CustomSelect";
import {
  createPlayback,
  sampleEnergy,
  computeEnergyPrefixSums,
} from "@/lib/playback";
import { KOS_APPLIANCES } from "@/lib/apiConfig";
import { historyChartPoints } from "@/lib/historyData";
import type { DisaggregationResult } from "@/types/alin";
import type { Signature } from "@/lib/loadSolver";

const fmt = (n: number, d = 3) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: d });

const n = (value: number, digits = 3) =>
  Number(value.toFixed(digits)).toString();

const MathFormula = memo(function MathFormula({ math }: { math: string }) {
  const html = useMemo(
    () =>
      katex.renderToString(math, {
        throwOnError: false,
        displayMode: true,
        trust: false,
        strict: false,
      }),
    [math],
  );
  return (
    <div
      className="playback-formula"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

const minuteCode = [
  "baca P, V, I, PF dari satu baris sensor",
  "S = V × I; D = sqrt(max(0, S² − P²))",
  "H tetap; pilih satu mode per perangkat",
  "v = [P / σP, D / σD]; w = 1",
  "45 sapuan: w[k] = clip(bᵀ(v − lainnya) / bᵀb)",
  "urutkan kandidat menurut residual + penalti",
  "P̂[k] = w[k] H[k, P]; simpan residual",
  "E[k] = E_meter × P̂[k] / P_meter",
  "jumlahkan E[k] pada semua titik dalam rentang",
];

const summaryCode = [
  "baca energi terukur setiap interval",
  "P_rata = 1000 × E_meter / durasi",
  "total = total + energi_interval",
  "tampilkan total energi dan biaya rentang",
];

const rangeCode = [
  "baca sampel sensor i secara kronologis",
  "ambil hasil dekomposisi P̂[k] dan residual",
  "alokasikan energi: E[k] = E_meter × P̂[k] / P_meter",
  "tambahkan ke akumulasi energi perangkat",
  "perbarui akumulasi total energi dan estimasi biaya",
];

export default function HistoryPlayback({
  data,
  onClose,
  signatures,
}: {
  data: DisaggregationResult;
  onClose: () => void;
  signatures?: Signature[];
}) {
  const minute = data.metadata.granularity === "minutely";
  const [mode, setMode] = useState<"single" | "range">("single");
  const [selected, setSelected] = useState(() =>
    Math.max(
      0,
      data.points.findIndex((p) => p.actualPower >= 1),
    ),
  );
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("1");

  // Precompute energy prefix sums in O(N) once per dataset
  const prefixSums = useMemo(() => computeEnergyPrefixSums(data), [data]);

  const safeSelected = Math.max(
    0,
    Math.min(Math.max(0, data.points.length - 1), selected),
  );

  // Compute solver trace & frames ONLY in single data mode for the selected point
  const { frames, trace } = useMemo(() => {
    if (mode !== "single") return { frames: [] };
    return createPlayback(data, safeSelected, signatures);
  }, [mode, data, safeSelected, signatures]);

  const frame = frames[Math.min(step, Math.max(0, frames.length - 1))];
  const point = data.points[safeSelected];

  // Active playback timer
  useEffect(() => {
    if (!playing || !data.points.length) return;

    if (mode === "range") {
      const delay = Math.round(180 / Number(speed));
      const timer = setTimeout(() => {
        setSelected((curr) => {
          if (curr + 1 >= data.points.length) {
            setPlaying(false);
            return curr;
          }
          return curr + 1;
        });
      }, delay);
      return () => clearTimeout(timer);
    } else {
      if (!frames.length) return;
      const delay = Math.round(280 / Number(speed));
      const timer = setTimeout(() => {
        setStep((index) => {
          if (index + 1 >= frames.length - 1) {
            setPlaying(false);
            return frames.length - 1;
          }
          return index + 1;
        });
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [playing, mode, selected, step, speed, frames.length, data.points.length]);

  const overview = useMemo(
    () => historyChartPoints(data.points, 40),
    [data.points],
  );

  const bars = [
    ...KOS_APPLIANCES.map((a) => ({
      id: a.id,
      name:
        a.id === "pompa_galon_standby"
          ? "Pompa"
          : a.name
              .replace("Charger ", "")
              .replace("Kipas Angin", "Kipas")
              .replace("Setrika Listrik", "Setrika"),
      color: a.color,
    })),
    { id: "unidentified", name: "Residual", color: "#84918e" },
  ];

  const timeIndex = mode === "single" ? (frame?.pointIndex ?? selected) : selected;
  const activeBucket = Math.floor(
    timeIndex / Math.max(1, Math.ceil(data.points.length / 40)),
  );

  const modelPower = useMemo(() => {
    if (!point) return 0;
    return Object.entries(point.powers)
      .filter(([k]) => k !== "unidentified")
      .reduce((s, [, p]) => s + p, 0);
  }, [point]);

  const maxPower = Math.max(
    1,
    point?.actualPower ?? 0,
    ...Object.values(mode === "single" ? (frame?.powers ?? {}) : (point?.powers ?? {})),
    ...(trace?.signatures.map((s) => s.power * (1 + s.tolerance)) ?? []),
  );

  const update =
    trace && frame?.updateIndex != null
      ? trace.updates[frame.updateIndex]
      : undefined;

  const meterEnergy = sampleEnergy(data.points[selected], "unidentified");

  const progressPct = data.points.length > 0
    ? ((selected + 1) / data.points.length) * 100
    : 0;

  if (!data.points.length || !point) {
    return <section className="panel">Belum ada data untuk diputar.</section>;
  }

  // Switch mode safely
  function switchMode(nextMode: "single" | "range") {
    if (mode === nextMode) return;
    setPlaying(false);
    if (nextMode === "single") {
      setStep(0);
    }
    setMode(nextMode);
  }

  // Switch to single mode and inspect steps for the active point
  function openStepsForCurrentPoint() {
    setPlaying(false);
    setMode("single");
    setStep(0);
  }

  function moveStep(next: number) {
    setPlaying(false);
    setStep(Math.max(0, Math.min(frames.length - 1, next)));
  }

  function selectPoint(index: number) {
    setPlaying(false);
    setSelected(Math.max(0, Math.min(data.points.length - 1, index)));
    setStep(0);
  }

  // Formula for range mode
  const rangeFormula = `P_i=\\sum_k\\widehat P_{ik}+R_i=${n(modelPower, 1)}+${n(point.powers.unidentified ?? 0, 1)}=${n(point.actualPower, 1)}\\;\\mathrm W,\\quad E_{1:${selected + 1}}=${n(prefixSums.cumTotal[selected] ?? 0, 6)}\\;\\mathrm{kWh}`;

  // Pseudocode line highlight in range mode
  const rangeCodeActiveIndex = playing
    ? 2
    : selected + 1 >= data.points.length
      ? 4
      : 0;

  return (
    <section
      className="panel history-playback"
      aria-label="Animasi perhitungan data riwayat"
    >
      <div className="playback-header">
        <div>
          <span className="overline">
            <Film size={12} /> LAB PERHITUNGAN / DATA AKTIF
          </span>
          <h2>
            {mode === "single"
              ? "Ikuti prosesnya, satu langkah."
              : "Pemutaran kronologis seluruh rentang."}
          </h2>
          <p>
            {data.metadata.timeframeLabel} ·{" "}
            {data.points.length.toLocaleString("id-ID")} titik dari hasil yang
            sedang ditampilkan.
            {mode === "range" && ` · ${fmt(180 / Number(speed), 0)} ms/titik.`}
          </p>
        </div>

        <div className="playback-header-tools">
          {/* Segmented Mode Switch */}
          <div
            className="playback-mode-toggle"
            role="tablist"
            aria-label="Mode pemutaran animasi"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "single"}
              className={mode === "single" ? "is-active" : ""}
              onClick={() => switchMode("single")}
            >
              Satu data
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "range"}
              className={mode === "range" ? "is-active" : ""}
              onClick={() => switchMode("range")}
            >
              Seluruh rentang
            </button>
          </div>

          <button
            className="playback-close"
            aria-label="Tutup animasi perhitungan"
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </div>
      </div>

      <div className="playback-source">
        <div>
          <span>
            {mode === "single"
              ? minute
                ? "Titik data yang ditelusuri"
                : "Interval fokus"
              : "Sampel sensor aktif"}
          </span>
          <strong>
            {data.points[selected].label}
            <small>
              {" "}
              · {selected + 1}/{data.points.length} ({progressPct.toFixed(1)}%)
            </small>
          </strong>
        </div>

        {mode === "single" ? (
          <div className="playback-sample-buttons">
            <button
              aria-label="Data animasi sebelumnya"
              disabled={selected === 0}
              onClick={() => selectPoint(selected - 1)}
            >
              <ChevronLeft size={15} />
            </button>
            <input
              type="range"
              aria-label="Pilih titik data animasi"
              min={0}
              max={Math.max(0, data.points.length - 1)}
              value={selected}
              onChange={(e) => selectPoint(Number(e.target.value))}
            />
            <button
              aria-label="Data animasi berikutnya"
              disabled={selected + 1 >= data.points.length}
              onClick={() => selectPoint(selected + 1)}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="playback-view-steps"
            onClick={openStepsForCurrentPoint}
            aria-label="Lihat langkah data ini"
          >
            <Eye size={14} />
            <span>Lihat langkah data ini</span>
          </button>
        )}
      </div>

      <div className="playback-layout">
        <div className="playback-stage">
          <div className="playback-stage-caption">
            <span
              className={`playback-state ${
                mode === "single"
                  ? `phase-${frame?.phase}`
                  : playing
                    ? "phase-update"
                    : "phase-read"
              }`}
            >
              {mode === "single"
                ? frame?.phase === "update"
                  ? `Sapuan ${update?.sweep}/45`
                  : frame?.phase === "total"
                    ? "Akumulasi energi"
                    : frame?.phase === "read"
                      ? "Pembacaan sensor"
                      : frame?.phase === "compare"
                        ? "Perbandingan kandidat"
                        : "Perhitungan"
                : playing
                  ? `Memutar (${fmt(180 / Number(speed), 0)} ms/titik)`
                  : selected + 1 >= data.points.length
                    ? "Selesai"
                    : "Jeda"}
            </span>
            <span>
              {mode === "single"
                ? `Langkah ${step + 1} / ${frames.length}`
                : `Titik ${selected + 1} / ${data.points.length} (${progressPct.toFixed(1)}%)`}
            </span>
          </div>

          <div
            className={`playback-live-values ${mode === "range" ? "is-range" : ""}`}
          >
            <div>
              <span>Data {point.label}</span>
              <strong>
                {fmt(point.actualPower, 2)} <small>W</small>
              </strong>
            </div>
            <div>
              <span>
                {mode === "single"
                  ? minute
                    ? "Daya model saat ini"
                    : "Energi terkumpul"
                  : "Daya model teralokasi"}
              </span>
              <strong>
                {mode === "single"
                  ? minute
                    ? fmt(
                        Object.values(frame?.powers ?? {}).reduce(
                          (s, p) => s + p,
                          0,
                        ),
                        2,
                      )
                    : fmt(frame?.cumulativeKwh ?? 0, 5)
                  : fmt(modelPower, 2)}{" "}
                <small>{mode === "single" && !minute ? "kWh" : "W"}</small>
              </strong>
            </div>
            <div>
              <span>Energi interval</span>
              <strong>
                {fmt(point.usageKwh, 6)} <small>kWh</small>
              </strong>
            </div>
            {mode === "range" && (
              <div>
                <span>Akumulasi s.d. titik ini</span>
                <strong>
                  {fmt(prefixSums.cumTotal[selected] ?? 0, 6)}{" "}
                  <small>kWh</small>
                </strong>
              </div>
            )}
          </div>

          {/* Bar chart or overview */}
          {minute || mode === "range" ? (
            <svg
              viewBox="0 0 600 238"
              className="playback-bars"
              role="img"
              aria-label={
                mode === "single"
                  ? `Aktivasi kandidat pada langkah ${step + 1}`
                  : `Kontribusi daya pada titik ${selected + 1}`
              }
            >
              <path d="M24 196H580" stroke="var(--border-default)" />
              {bars.map((bar, index) => {
                const value =
                  mode === "single"
                    ? (frame?.powers[bar.id] ?? 0)
                    : (point.powers[bar.id] ?? 0);
                const height = Math.min(155, (value / maxPower) * 155);
                const active = mode === "single" && frame?.activeId === bar.id;
                const settled =
                  mode === "range" ||
                  ["reconstruct", "energy", "total"].includes(
                    frame?.phase ?? "",
                  );
                return (
                  <g key={bar.id}>
                    <rect
                      className="playback-bar"
                      data-active={active}
                      x={42 + index * 90}
                      y={196 - Math.max(2, height)}
                      width={48}
                      height={Math.max(2, height)}
                      rx={4}
                      fill={
                        active
                          ? "var(--playback-active)"
                          : settled
                            ? bar.color
                            : value > 0
                              ? "var(--text-secondary)"
                              : "var(--bg-elevated)"
                      }
                    />
                    <text
                      x={66 + index * 90}
                      y={183 - Math.max(2, height)}
                      textAnchor="middle"
                      fill={
                        active
                          ? "var(--playback-active)"
                          : "var(--text-secondary)"
                      }
                      fontSize="11"
                    >
                      {fmt(value, 1)}
                    </text>
                    <text
                      x={66 + index * 90}
                      y="221"
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="10"
                    >
                      {bar.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <svg
              viewBox="0 0 600 238"
              className="playback-bars"
              role="img"
              aria-label="Penjumlahan energi interval"
            >
              <path d="M24 196H580" stroke="var(--border-default)" />
              {overview.map((p, index) => {
                const width = 540 / Math.max(1, overview.length);
                const height =
                  (p.usageKwh /
                    Math.max(0.00001, ...overview.map((p) => p.usageKwh))) *
                  155;
                return (
                  <rect
                    className="playback-bar"
                    key={index}
                    x={30 + index * width}
                    y={196 - Math.max(2, height)}
                    width={Math.max(2, width - 3)}
                    height={Math.max(2, height)}
                    rx={2}
                    fill={
                      index === activeBucket
                        ? "var(--playback-active)"
                        : index < activeBucket
                          ? "var(--success)"
                          : "var(--border-default)"
                    }
                  />
                );
              })}
              <text x="30" y="222" fill="var(--text-muted)" fontSize="11">
                {data.points[0]?.label}
              </text>
              <text
                x="570"
                y="222"
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="11"
              >
                {data.points.at(-1)?.label}
              </text>
            </svg>
          )}

          {/* Compact Overview Progress Strip in Range Mode */}
          {mode === "range" && (
            <div className="playback-overview-container">
              <div className="playback-overview-caption">
                <span>Perjalanan seluruh rentang ({data.points.length} titik)</span>
                <span>Posisi: {point.label}</span>
              </div>
              <svg
                viewBox="0 0 600 52"
                className="playback-range-strip"
                role="img"
                aria-label={`Posisi titik ${selected + 1} dari ${data.points.length}`}
              >
                <path d="M24 40H580" stroke="var(--border-default)" />
                {overview.map((p, index) => {
                  const barWidth = 540 / Math.max(1, overview.length);
                  const maxVal = Math.max(
                    0.00001,
                    ...overview.map((o) => o.usageKwh),
                  );
                  const barHeight = Math.min(26, (p.usageKwh / maxVal) * 26);
                  const isPast = index <= activeBucket;
                  const isCurrent = index === activeBucket;
                  return (
                    <rect
                      key={index}
                      x={30 + index * barWidth}
                      y={40 - Math.max(2, barHeight)}
                      width={Math.max(2, barWidth - 3)}
                      height={Math.max(2, barHeight)}
                      rx={1.5}
                      fill={
                        isCurrent
                          ? "var(--playback-active)"
                          : isPast
                            ? "var(--accent)"
                            : "var(--border-subtle)"
                      }
                      opacity={isCurrent ? 1 : isPast ? 0.8 : 0.35}
                    />
                  );
                })}
                <line
                  x1={
                    30 +
                    activeBucket * (540 / Math.max(1, overview.length)) +
                    270 / Math.max(1, overview.length)
                  }
                  y1={4}
                  x2={
                    30 +
                    activeBucket * (540 / Math.max(1, overview.length)) +
                    270 / Math.max(1, overview.length)
                  }
                  y2={40}
                  stroke="var(--playback-active)"
                  strokeWidth={2}
                />
                <text x="30" y="50" fill="var(--text-muted)" fontSize="9">
                  {data.points[0]?.label}
                </text>
                <text
                  x="570"
                  y="50"
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="9"
                >
                  {data.points.at(-1)?.label}
                </text>
              </svg>
            </div>
          )}

          <div
            className="playback-step-text"
            aria-live="polite"
            aria-atomic="true"
          >
            <h3>
              {mode === "single"
                ? frame?.title
                : `Sampel ${selected + 1} dari ${data.points.length} · Waktu ${point.label}`}
            </h3>
            <p>
              {mode === "single"
                ? frame?.detail
                : `Daya meter: ${fmt(point.actualPower, 1)} W, daya teralokasi model: ${fmt(modelPower, 1)} W, residual: ${fmt(point.powers.unidentified ?? 0, 1)} W. Energi interval: ${fmt(point.usageKwh, 6)} kWh, akumulasi rentang: ${fmt(prefixSums.cumTotal[selected] ?? 0, 6)} kWh (${progressPct.toFixed(1)}%).`}
            </p>
          </div>

          <MathFormula
            math={mode === "single" ? (frame?.formula ?? "") : rangeFormula}
          />

          {mode === "single" && frame?.phase === "compare" && trace && (
            <div className="playback-candidates">
              {trace.candidates.slice(0, 3).map((candidate, i) => (
                <div className={i === 0 ? "is-selected" : ""} key={i}>
                  <span>
                    {i + 1}. {candidate.name}
                  </span>
                  <strong>{fmt(candidate.score, 4)}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="playback-code">
          <div className="playback-code-header">
            <span className="editor-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              {mode === "single"
                ? minute
                  ? "solver / bounded NNLS"
                  : "ringkasan / energi meter"
                : "seluruh rentang / per sampel"}
            </span>
          </div>
          <ol>
            {(mode === "single"
              ? minute
                ? minuteCode
                : summaryCode
              : rangeCode
            ).map((line, index) => {
              const isActive =
                mode === "single"
                  ? frame?.line === index
                  : rangeCodeActiveIndex === index;
              return (
                <li
                  className={isActive ? "is-active" : ""}
                  data-active={isActive}
                  key={index}
                >
                  <span>{index + 1}</span>
                  <code>{line}</code>
                </li>
              );
            })}
          </ol>
          <div className="playback-code-note">
            {mode === "single" ? (
              minute ? (
                <>
                  <strong>H tetap, W diperbarui.</strong>
                  <p>
                    Jejak ini merekam koordinat kandidat terbaik dari solver yang
                    sama dengan analisis riwayat.
                  </p>
                  <p>
                    Warna merah: koefisien yang sedang dihitung. Warna
                    perangkat: hasil akhir. Ambiguitas tetap berlaku.
                  </p>
                </>
              ) : (
                <>
                  <strong>Ringkasan memakai energi terukur.</strong>
                  <p>
                    Identitas perangkat tidak ditebak dari agregat. Pemutaran
                    menambahkan energi interval yang benar-benar ada di rentang
                    ini.
                  </p>
                </>
              )
            ) : (
              <>
                <strong>Pemutaran seluruh rentang data.</strong>
                <p>
                  Mode ini memutar seluruh{" "}
                  {data.points.length.toLocaleString("id-ID")} titik data secara
                  berurutan per sampel ({fmt(180 / Number(speed), 0)} ms/titik).
                </p>
                <p>
                  Hasil per titik dirangkum tanpa mengulang 45 sapuan solver
                  pada tiap titik. Klik &quot;Lihat langkah data ini&quot; untuk
                  mempelajari optimasi solver pada titik yang sedang aktif.
                </p>
              </>
            )}
          </div>

          {mode === "single" &&
            trace &&
            ["basis", "initial", "update"].includes(frame?.phase ?? "") && (
              <div className="playback-basis">
                <span>H kandidat terpilih [P, D]</span>
                {trace.signatures.map((s, index) => (
                  <div
                    className={
                      frame?.activeId === s.applianceId ? "is-active" : ""
                    }
                    key={index}
                  >
                    <span>
                      {KOS_APPLIANCES.find((a) => a.id === s.applianceId)?.name}{" "}
                      · {s.mode}
                    </span>
                    <code>
                      [{fmt(s.power, 2)}, {fmt(s.nonActive, 2)}]
                    </code>
                  </div>
                ))}
              </div>
            )}
        </aside>
      </div>

      {/* Energy breakdown in single mode */}
      {mode === "single" && frame?.phase === "energy" && minute && (
        <div className="playback-energy-breakdown">
          {data.applianceBreakdown.map((a) => (
            <div key={a.id}>
              <span>
                <i style={{ background: a.color }} />
                {a.name}
              </span>
              <strong>
                {fmt(sampleEnergy(data.points[selected], a.id), 6)} kWh
              </strong>
            </div>
          ))}
          <p>Residual pada titik ini: {fmt(meterEnergy, 6)} kWh.</p>
        </div>
      )}

      {/* Total box in single mode */}
      {mode === "single" && frame?.phase === "total" && (
        <div className="playback-total" data-testid="playback-total">
          <span>Energi seluruh rentang</span>
          <strong>{fmt(data.metadata.totalEnergyMeasuredKwh, 6)} kWh</strong>
          <span>Estimasi biaya</span>
          <strong>Rp {fmt(data.metadata.estimatedCostIdr, 0)}</strong>
        </div>
      )}

      {/* Breakdown & total in range mode */}
      {mode === "range" && (
        <>
          <div className="playback-energy-breakdown">
            {data.applianceBreakdown.map((a) => {
              const cumAppKwh =
                prefixSums.cumByAppliance[a.id]?.[selected] ?? 0;
              return (
                <div key={a.id}>
                  <span>
                    <i style={{ background: a.color }} />
                    {a.name}
                  </span>
                  <strong>{fmt(cumAppKwh, 6)} kWh</strong>
                </div>
              );
            })}
            <p>
              Residual akumulasi:{" "}
              {fmt(
                prefixSums.cumByAppliance["unidentified"]?.[selected] ?? 0,
                6,
              )}{" "}
              kWh. Akumulasi s.d. titik ini:{" "}
              {fmt(prefixSums.cumTotal[selected] ?? 0, 6)} kWh (
              {progressPct.toFixed(1)}%).
            </p>
          </div>

          <div className="playback-total" data-testid="playback-total">
            <span>Akumulasi s.d. titik ini</span>
            <strong>
              {fmt(prefixSums.cumTotal[selected] ?? 0, 6)} kWh
            </strong>
            <span>Estimasi biaya s.d. titik ini</span>
            <strong>
              Rp {fmt(prefixSums.cumCost[selected] ?? 0, 0)}
            </strong>
          </div>
        </>
      )}

      {/* Controls */}
      <div className="playback-controls">
        <div className="playback-transport">
          <button
            aria-label={
              mode === "single"
                ? "Ulangi animasi"
                : "Ulangi pemutaran rentang"
            }
            onClick={() => {
              setPlaying(false);
              if (mode === "single") moveStep(0);
              else setSelected(0);
            }}
          >
            <RotateCcw size={15} />
          </button>
          <button
            aria-label={
              mode === "single"
                ? "Langkah animasi sebelumnya"
                : "Titik data sebelumnya"
            }
            disabled={mode === "single" ? step === 0 : selected === 0}
            onClick={() => {
              if (mode === "single") moveStep(step - 1);
              else selectPoint(selected - 1);
            }}
          >
            <SkipBack size={15} />
          </button>
          <button
            className="playback-play"
            aria-label={
              mode === "single"
                ? playing
                  ? "Jeda animasi"
                  : "Putar animasi"
                : playing
                  ? "Jeda pemutaran rentang"
                  : "Putar seluruh rentang"
            }
            disabled={
              mode === "single"
                ? frames.length === 0
                : data.points.length === 0
            }
            onClick={() => {
              if (mode === "single") {
                if (step >= frames.length - 1) setStep(0);
              } else {
                if (selected >= data.points.length - 1) setSelected(0);
              }
              setPlaying((v) => !v);
            }}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
            <span>{playing ? "Jeda" : "Putar"}</span>
          </button>
          <button
            aria-label={
              mode === "single"
                ? "Langkah animasi berikutnya"
                : "Titik data berikutnya"
            }
            disabled={
              mode === "single"
                ? step + 1 >= frames.length
                : selected + 1 >= data.points.length
            }
            onClick={() => {
              if (mode === "single") moveStep(step + 1);
              else selectPoint(selected + 1);
            }}
          >
            <SkipForward size={15} />
          </button>
        </div>

        <label className="playback-speed">
          <span>Kecepatan</span>
          <CustomSelect
            ariaLabel={
              mode === "single"
                ? "Kecepatan animasi"
                : "Kecepatan pemutaran rentang"
            }
            compact
            value={speed}
            onChange={setSpeed}
            options={["0.5", "1", "2", "4"].map((value) => ({
              value,
              label: `${value}×`,
            }))}
          />
          {mode === "range" && (
            <span className="playback-tempo-hint">
              {fmt(180 / Number(speed), 0)} ms/titik
            </span>
          )}
        </label>
      </div>

      <input
        className="playback-timeline"
        type="range"
        aria-label={
          mode === "single"
            ? "Posisi langkah animasi"
            : "Posisi titik seluruh rentang"
        }
        min={0}
        max={
          mode === "single"
            ? Math.max(0, frames.length - 1)
            : Math.max(0, data.points.length - 1)
        }
        value={mode === "single" ? step : selected}
        onChange={(e) => {
          if (mode === "single") moveStep(Number(e.target.value));
          else selectPoint(Number(e.target.value));
        }}
      />

      <p className="playback-footnote">
        Pemutaran memakai data yang sudah dimuat; tidak mengirim permintaan
        sensor baru. Rumus dan angka bukan simulasi acak.
      </p>
    </section>
  );
}
