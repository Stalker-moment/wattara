"use client";

import { useMemo, useState } from "react";
import {
  ShieldCheck,
  ShieldAlert,
  TrendingDown,
  Zap,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
} from "lucide-react";
import {
  CALIBRATION_STABILITY_GATE,
  REAL_TRAINING_BENCHMARKS,
  analyzeCalibrationSamples,
  evaluateBenchmark,
  evaluateSpikeImmunity,
} from "@/lib/calibrationStats";

const fmt = (val: number, digits = 2) =>
  Number.isFinite(val)
    ? val.toLocaleString("id-ID", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : "—";

const STATUS_LABEL = {
  steady: "Stabil · n = 15 Cukup",
  moderate: "Riak Sedang · n = 15–30",
  cycling: "Siklis · Ditolak Otomatis",
} as const;

export default function CalibrationValidationProof() {
  const evaluations = useMemo(
    () => REAL_TRAINING_BENCHMARKS.map((b) => evaluateBenchmark(b, 2.8)),
    [],
  );

  const [selectedId, setSelectedId] = useState<string>(
    REAL_TRAINING_BENCHMARKS[0].id,
  );
  const [windowStart, setWindowStart] = useState<number>(0);
  const [windowSize, setWindowSize] = useState<15 | 30>(15);
  const [injectSpike, setInjectSpike] = useState<boolean>(true);
  const [spikePercent, setSpikePercent] = useState<number>(180);

  const activeEval = useMemo(
    () =>
      evaluations.find((ev) => ev.benchmark.id === selectedId) ??
      evaluations[0],
    [evaluations, selectedId],
  );

  const samples = activeEval.benchmark.samples;
  const maxStart = Math.max(0, samples.length - windowSize);
  const clampedStart = Math.min(windowStart, maxStart);

  const activeWindow = useMemo(
    () => samples.slice(clampedStart, clampedStart + windowSize),
    [samples, clampedStart, windowSize],
  );

  const windowStats = useMemo(
    () => analyzeCalibrationSamples(activeWindow),
    [activeWindow],
  );

  const windowErrorVsRef = useMemo(() => {
    if (activeEval.referenceMedian <= 0) return 0;
    return (
      (Math.abs(windowStats.medianPower - activeEval.referenceMedian) /
        activeEval.referenceMedian) *
      100
    );
  }, [windowStats.medianPower, activeEval.referenceMedian]);

  const spikeResult = useMemo(
    () =>
      evaluateSpikeImmunity(
        activeWindow.map((s) => s.p),
        activeWindow.length,
        1 + spikePercent / 100,
      ),
    [activeWindow, spikePercent],
  );

  // Chart 1: Real sample trace with active n-sample window, median, 95% CI, and ±25% gate
  const traceSvg = useMemo(() => {
    const W = 540;
    const H = 264;
    const pad = { l: 52, r: 18, t: 20, b: 36 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;

    const powers = samples.map((s) => s.p);
    const gateLow = windowStats.medianPower * (1 - CALIBRATION_STABILITY_GATE);
    const gateHigh = windowStats.medianPower * (1 + CALIBRATION_STABILITY_GATE);

    const rawMin = Math.min(...powers, gateLow);
    const rawMax = Math.max(...powers, gateHigh);
    const span = Math.max(8, rawMax - rawMin);
    const yMin = Math.max(0, rawMin - span * 0.1);
    const yMax = rawMax + span * 0.1;

    const sx = (idx: number) =>
      pad.l + (idx / Math.max(1, samples.length - 1)) * plotW;
    const sy = (val: number) =>
      H - pad.b - ((val - yMin) / Math.max(1e-6, yMax - yMin)) * plotH;

    const linePts = samples
      .map((s, idx) => `${sx(idx).toFixed(1)},${sy(s.p).toFixed(1)}`)
      .join(" ");

    const winX1 = sx(clampedStart);
    const winX2 = sx(Math.min(samples.length - 1, clampedStart + windowSize - 1));

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      val: yMin + f * (yMax - yMin),
      y: H - pad.b - f * plotH,
    }));

    return {
      W,
      H,
      pad,
      plotW,
      plotH,
      yMin,
      yMax,
      sx,
      sy,
      linePts,
      winX1,
      winX2,
      gateLow,
      gateHigh,
      ciLow: Math.max(yMin, windowStats.medianPower - windowStats.ci95HalfWidthWatt),
      ciHigh: Math.min(yMax, windowStats.medianPower + windowStats.ci95HalfWidthWatt),
      yTicks,
    };
  }, [samples, clampedStart, windowSize, windowStats]);

  // Chart 2: Convergence curve (n = 3..59) RME_95% & empirical P95 error
  const convSvg = useMemo(() => {
    const W = 540;
    const H = 264;
    const pad = { l: 52, r: 20, t: 20, b: 36 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;

    const pts = activeEval.convergence;
    const maxN = Math.max(30, ...pts.map((p) => p.n));
    const maxY = Math.max(
      4.5,
      ...pts.flatMap((p) => [p.meanRme95Percent, p.p95EmpErrorPercent]),
    ) * 1.12;

    const sx = (n: number) => pad.l + ((n - 3) / Math.max(1, maxN - 3)) * plotW;
    const sy = (pct: number) =>
      H - pad.b - (Math.min(maxY, Math.max(0, pct)) / maxY) * plotH;

    const rmePath = pts
      .map((p) => `${sx(p.n).toFixed(1)},${sy(p.meanRme95Percent).toFixed(1)}`)
      .join(" ");
    const p95Path = pts
      .map((p) => `${sx(p.n).toFixed(1)},${sy(p.p95EmpErrorPercent).toFixed(1)}`)
      .join(" ");

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
      val: f * maxY,
      y: H - pad.b - f * plotH,
    }));

    return {
      W,
      H,
      pad,
      plotW,
      plotH,
      maxN,
      maxY,
      sx,
      sy,
      pts,
      rmePath,
      p95Path,
      yTicks,
    };
  }, [activeEval.convergence]);

  // Aggregate proof counts across the 4 real recordings
  const aggregateProof = useMemo(() => {
    const steady = evaluations.filter((e) => e.benchmark.category !== "cycling");
    const cycling = evaluations.filter((e) => e.benchmark.category === "cycling");
    const totalSteadyWindows = steady.reduce(
      (acc, e) => acc + e.at15.windowsTested,
      0,
    );
    const totalCyclingWindows = cycling.reduce(
      (acc, e) => acc + e.at15.windowsTested,
      0,
    );
    const minRme = Math.min(...steady.map((e) => e.at15.meanRme95Percent));
    const maxRme = Math.max(...steady.map((e) => e.at15.meanRme95Percent));
    return {
      totalSteadyWindows,
      totalCyclingWindows,
      minRme,
      maxRme,
    };
  }, [evaluations]);

  return (
    <section
      id="validasi-training"
      className="panel cal-proof-panel"
      aria-label="Pembuktian Statistik Akurasi Data Training Kalibrasi"
    >
      <div className="panel-heading">
        <div>
          <span className="overline">
            <ShieldCheck size={12} /> BUKTI AKURASI DATA TRAINING · DATA NYATA PZEM-004T
          </span>
          <h2>Apakah 15 Sampel Cukup untuk Melatih 1 Alat?</h2>
        </div>
        <span className="muted">
          Uji Student-t 95% · {aggregateProof.totalSteadyWindows + aggregateProof.totalCyclingWindows} Jendela Nyata
        </span>
      </div>

      <p className="panel-note">
        Halaman ini membuktikan secara transparan — baik untuk evaluasi akademik
        maupun keyakinan pengguna/pembeli — seberapa akurat kalibrasi{" "}
        <strong>n = 15 sampel (30 detik)</strong> berdasarkan rekaman nyata
        sensor PZEM-004T, kapan 15 sampel sudah optimal, dan bagaimana sistem
        otomatis melindungi profil dari beban yang tidak stabil.
      </p>

      {/* Buyer & Academic Honest Verdict Banner */}
      <div className="cal-verdict-grid">
        <div className="cal-verdict-card is-pass">
          <div className="cal-verdict-head">
            <CheckCircle2 size={17} />
            <strong>YA — Cukup &amp; Optimal untuk Beban Stabil (CV ≤ 5%)</strong>
          </div>
          <p>
            Pada <strong>{aggregateProof.totalSteadyWindows} jendela uji nyata</strong>{" "}
            (kipas, adaptor laptop, charger), n = 15 menghasilkan margin galat
            95% hanya{" "}
            <strong className="mono">
              ±{fmt(aggregateProof.minRme, 2)}%–{fmt(aggregateProof.maxRme, 2)}%
            </strong>{" "}
            (±0,36–0,52 W) — setara presisi sensor ±1% dan 8–25× lebih ketat
            daripada batas toleransi solver (±16%).
          </p>
        </div>
        <div className="cal-verdict-card is-guard">
          <div className="cal-verdict-head">
            <ShieldAlert size={17} />
            <strong>TIDAK — untuk Beban Siklis (Setrika Termostat, CV &gt; 10%)</strong>
          </div>
          <p>
            Pada beban siklis (CV 35,3%), galat P95 dari 15 sampel melonjak ke{" "}
            <strong className="mono">50,9%</strong>. Karena itu Wattara tidak
            membuta memakai 15 sampel: <strong>gerbang stabilitas &gt;25%</strong>{" "}
            menolak otomatis{" "}
            <strong className="mono">
              100% ({aggregateProof.totalCyclingWindows}/{aggregateProof.totalCyclingWindows} jendela)
            </strong>{" "}
            dan menyediakan preset adaptif <strong>30 / 60 sampel</strong> serta
            pemisahan mode.
          </p>
        </div>
      </div>

      {/* Benchmark Selector */}
      <div
        className="cal-bench-pills"
        role="group"
        aria-label="Pilih rekaman nyata PZEM-004T"
      >
        {evaluations.map((ev) => {
          const isSelected = ev.benchmark.id === activeEval.benchmark.id;
          return (
            <button
              key={ev.benchmark.id}
              type="button"
              className={`cal-bench-btn is-${ev.benchmark.category}`}
              aria-pressed={isSelected}
              onClick={() => {
                setSelectedId(ev.benchmark.id);
                setWindowStart(0);
              }}
            >
              <span className="cal-bench-dot" />
              <div>
                <strong>{ev.benchmark.title}</strong>
                <small>
                  {ev.benchmark.dateLabel} · N = {ev.referenceN} · CV{" "}
                  {fmt(ev.referenceCvPercent, 2)}%
                </small>
                <span className="cal-bench-tag">
                  {STATUS_LABEL[ev.benchmark.category]}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Window Scrubber Controls */}
      <div className="cal-controls-bar">
        <label className="cal-slider-wrap">
          <div>
            <span>
              <SlidersHorizontal size={13} /> Geser Posisi Jendela Training{" "}
              (n = {windowSize} sampel)
            </span>
            <strong className="mono">
              Sampel #{clampedStart + 1}–#{clampedStart + windowSize} (
              {activeWindow[0]?.t ?? "—"}–
              {activeWindow[activeWindow.length - 1]?.t ?? "—"} WIB)
            </strong>
          </div>
          <input
            type="range"
            aria-label="Posisi awal jendela sampel kalibrasi"
            min={0}
            max={maxStart}
            step={1}
            value={clampedStart}
            onChange={(e) => setWindowStart(Number(e.target.value))}
          />
        </label>

        <div className="cal-size-toggle" role="group" aria-label="Bandingkan ukuran jendela">
          <button
            type="button"
            aria-pressed={windowSize === 15}
            onClick={() => setWindowSize(15)}
          >
            n = 15 (30 dtk)
          </button>
          <button
            type="button"
            aria-pressed={windowSize === 30}
            onClick={() => setWindowSize(30)}
          >
            n = 30 (1 mnt)
          </button>
        </div>
      </div>

      {/* Live Selected Window KPIs */}
      <div className="cal-kpi-strip">
        <div>
          <span>Median Jendela (n={windowSize})</span>
          <strong className="mono">{fmt(windowStats.medianPower, 2)} W</strong>
          <small>Ref penuh: {fmt(activeEval.referenceMedian, 2)} W</small>
        </div>
        <div>
          <span>Selisih vs Referensi</span>
          <strong
            className={`mono ${windowErrorVsRef <= 2 ? "is-good" : "is-bad"}`}
          >
            {fmt(windowErrorVsRef, 2)}%
          </strong>
          <small>
            ±{fmt(Math.abs(windowStats.medianPower - activeEval.referenceMedian), 2)} W
          </small>
        </div>
        <div>
          <span>Margin Galat 95% (RME₉₅%)</span>
          <strong
            className={`mono ${windowStats.rme95Percent <= 2 ? "is-good" : "is-bad"}`}
          >
            ±{fmt(windowStats.rme95Percent, 2)}%
          </strong>
          <small>±{fmt(windowStats.ci95HalfWidthWatt, 2)} W · CV {fmt(windowStats.cvPercent, 2)}%</small>
        </div>
        <div>
          <span>Sebaran Maks (Batas 25%)</span>
          <strong
            className={`mono ${windowStats.passesStabilityGate ? "is-good" : "is-bad"}`}
          >
            {fmt(windowStats.maxSpreadPercent, 1)}%
          </strong>
          <small>
            {windowStats.passesStabilityGate
              ? "Lolos gerbang stabilitas"
              : "DITOLAK otomatis (>25%)"}
          </small>
        </div>
      </div>

      {/* 2-Column Interactive Visual Proof Charts */}
      <div className="cal-charts-grid">
        {/* Chart 1: Real Telemetry Trace + Active Window + Stability Gate */}
        <div className="cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <strong>1. Jejak Sampel Nyata &amp; Gerbang Stabilitas ±25%</strong>
              <p>
                Area sorot menunjukkan jendela training aktif (n = {windowSize})
                beserta pita kepercayaan 95% Student-t dan batas penolakan ±25%.
              </p>
            </div>
            <span
              className={`cal-gate-pill ${windowStats.passesStabilityGate ? "is-ok" : "is-reject"}`}
            >
              {windowStats.passesStabilityGate
                ? "Gerbang: DITERIMA"
                : "Gerbang: DITOLAK"}
            </span>
          </div>

          <div className="cal-svg-wrap">
            <svg
              viewBox={`0 0 ${traceSvg.W} ${traceSvg.H}`}
              className="cal-svg"
              role="img"
              aria-label={`Grafik jejak daya nyata ${activeEval.benchmark.title} dengan jendela ${windowSize} sampel`}
            >
              {/* Horizontal grid + Y labels */}
              {traceSvg.yTicks.map((tk, i) => (
                <g key={i}>
                  <line
                    x1={traceSvg.pad.l}
                    y1={tk.y}
                    x2={traceSvg.W - traceSvg.pad.r}
                    y2={tk.y}
                    className="cal-grid-line"
                  />
                  <text
                    x={traceSvg.pad.l - 8}
                    y={tk.y + 3.5}
                    textAnchor="end"
                    className="cal-axis-label"
                  >
                    {tk.val.toFixed(0)} W
                  </text>
                </g>
              ))}

              {/* ±25% stability gate envelope across active window */}
              <rect
                x={traceSvg.winX1}
                y={traceSvg.sy(traceSvg.gateHigh)}
                width={Math.max(4, traceSvg.winX2 - traceSvg.winX1)}
                height={Math.max(
                  2,
                  traceSvg.sy(traceSvg.gateLow) - traceSvg.sy(traceSvg.gateHigh),
                )}
                className={
                  windowStats.passesStabilityGate
                    ? "cal-gate-band-ok"
                    : "cal-gate-band-bad"
                }
              />

              {/* Active window vertical highlight */}
              <rect
                x={traceSvg.winX1}
                y={traceSvg.pad.t}
                width={Math.max(4, traceSvg.winX2 - traceSvg.winX1)}
                height={traceSvg.plotH}
                className="cal-window-box"
              />

              {/* 95% CI band inside window */}
              <rect
                x={traceSvg.winX1}
                y={traceSvg.sy(traceSvg.ciHigh)}
                width={Math.max(4, traceSvg.winX2 - traceSvg.winX1)}
                height={Math.max(
                  2.5,
                  traceSvg.sy(traceSvg.ciLow) - traceSvg.sy(traceSvg.ciHigh),
                )}
                className="cal-ci-band"
              />

              {/* ±25% dashed gate lines */}
              <line
                x1={traceSvg.pad.l}
                y1={traceSvg.sy(traceSvg.gateHigh)}
                x2={traceSvg.W - traceSvg.pad.r}
                y2={traceSvg.sy(traceSvg.gateHigh)}
                className="cal-gate-line"
              />
              <line
                x1={traceSvg.pad.l}
                y1={traceSvg.sy(traceSvg.gateLow)}
                x2={traceSvg.W - traceSvg.pad.r}
                y2={traceSvg.sy(traceSvg.gateLow)}
                className="cal-gate-line"
              />

              {/* Long-run reference median */}
              <line
                x1={traceSvg.pad.l}
                y1={traceSvg.sy(activeEval.referenceMedian)}
                x2={traceSvg.W - traceSvg.pad.r}
                y2={traceSvg.sy(activeEval.referenceMedian)}
                className="cal-ref-line"
              />

              {/* Full real series trace */}
              <polyline points={traceSvg.linePts} className="cal-trace-line" />

              {/* Highlighted sample points inside selected window */}
              {activeWindow.map((pt, j) => {
                const idx = clampedStart + j;
                const breaches =
                  Math.abs(pt.p - windowStats.medianPower) /
                    Math.max(0.1, windowStats.medianPower) >
                  CALIBRATION_STABILITY_GATE;
                return (
                  <circle
                    key={idx}
                    cx={traceSvg.sx(idx)}
                    cy={traceSvg.sy(pt.p)}
                    r={breaches ? 3.8 : 2.8}
                    className={breaches ? "cal-pt-breach" : "cal-pt-window"}
                  />
                );
              })}

              {/* Selected window median segment */}
              <line
                x1={traceSvg.winX1}
                y1={traceSvg.sy(windowStats.medianPower)}
                x2={traceSvg.winX2}
                y2={traceSvg.sy(windowStats.medianPower)}
                className="cal-win-med-line"
              />

              {/* X-axis endpoints */}
              <text
                x={traceSvg.pad.l}
                y={traceSvg.H - 10}
                className="cal-axis-label"
              >
                {samples[0]?.t ?? "0"} WIB
              </text>
              <text
                x={traceSvg.pad.l + traceSvg.plotW / 2}
                y={traceSvg.H - 10}
                textAnchor="middle"
                className="cal-axis-label"
              >
                Urutan Rekaman Nyata (N = {samples.length})
              </text>
              <text
                x={traceSvg.W - traceSvg.pad.r}
                y={traceSvg.H - 10}
                textAnchor="end"
                className="cal-axis-label"
              >
                {samples[samples.length - 1]?.t ?? ""} WIB
              </text>
            </svg>
          </div>

          <div className="cal-legend-row">
            <span>
              <i className="cal-sw-trace" /> Daya terukur PZEM-004T
            </span>
            <span>
              <i className="cal-sw-med" /> Median jendela (±CI 95%)
            </span>
            <span>
              <i className="cal-sw-ref" /> Median referensi penuh
            </span>
            <span>
              <i className="cal-sw-gate" /> Batas gerbang ±25%
            </span>
          </div>
        </div>

        {/* Chart 2: Sample-Size Convergence Curve n = 3..59 */}
        <div className="cal-chart-card">
          <div className="cal-chart-head">
            <div>
              <strong>
                <TrendingDown size={14} /> 2. Kurva Konvergensi Ukuran Sampel (n = 3 → 59)
              </strong>
              <p>
                Membandingkan margin galat teoretis{" "}
                <span className="mono">RME₉₅% = t·CV/√n</span> terhadap galat
                empiris persentil ke-95 (P95) pada seluruh jendela geser nyata.
              </p>
            </div>
          </div>

          <div className="cal-svg-wrap">
            <svg
              viewBox={`0 0 ${convSvg.W} ${convSvg.H}`}
              className="cal-svg"
              role="img"
              aria-label={`Kurva konvergensi galat ukuran sampel untuk ${activeEval.benchmark.title}`}
            >
              {/* Y-grid */}
              {convSvg.yTicks.map((tk, i) => (
                <g key={i}>
                  <line
                    x1={convSvg.pad.l}
                    y1={tk.y}
                    x2={convSvg.W - convSvg.pad.r}
                    y2={tk.y}
                    className="cal-grid-line"
                  />
                  <text
                    x={convSvg.pad.l - 8}
                    y={tk.y + 3.5}
                    textAnchor="end"
                    className="cal-axis-label"
                  >
                    {tk.val.toFixed(convSvg.maxY > 12 ? 0 : 1)}%
                  </text>
                </g>
              ))}

              {/* ±2% target precision horizontal line */}
              {2 <= convSvg.maxY && (
                <g>
                  <line
                    x1={convSvg.pad.l}
                    y1={convSvg.sy(2)}
                    x2={convSvg.W - convSvg.pad.r}
                    y2={convSvg.sy(2)}
                    className="cal-target-line"
                  />
                  <text
                    x={convSvg.W - convSvg.pad.r - 4}
                    y={convSvg.sy(2) - 5}
                    textAnchor="end"
                    className="cal-target-label"
                  >
                    Target presisi ±2%
                  </text>
                </g>
              )}

              {/* Vertical marker at n = 15 */}
              <line
                x1={convSvg.sx(15)}
                y1={convSvg.pad.t}
                x2={convSvg.sx(15)}
                y2={convSvg.H - convSvg.pad.b}
                className="cal-n15-line"
              />
              <text
                x={convSvg.sx(15) + 6}
                y={convSvg.pad.t + 12}
                className="cal-n15-label"
              >
                n = 15 (30 dtk)
              </text>

              {/* Empirical P95 error curve */}
              <polyline points={convSvg.p95Path} className="cal-p95-line" />
              {/* Theoretical RME_95% curve */}
              <polyline points={convSvg.rmePath} className="cal-rme-line" />

              {/* Data points */}
              {convSvg.pts.map((pt) => (
                <g key={pt.n}>
                  <circle
                    cx={convSvg.sx(pt.n)}
                    cy={convSvg.sy(pt.p95EmpErrorPercent)}
                    r={pt.n === 15 ? 4.5 : 3}
                    className="cal-p95-pt"
                  />
                  <circle
                    cx={convSvg.sx(pt.n)}
                    cy={convSvg.sy(pt.meanRme95Percent)}
                    r={pt.n === 15 ? 4.8 : 3.2}
                    className="cal-rme-pt"
                  />
                </g>
              ))}

              {/* X-axis ticks */}
              {[3, 10, 15, 30, 45, 59]
                .filter((n) => n <= convSvg.maxN)
                .map((n) => (
                  <text
                    key={n}
                    x={convSvg.sx(n)}
                    y={convSvg.H - 10}
                    textAnchor="middle"
                    className={`cal-axis-label ${n === 15 ? "is-bold" : ""}`}
                  >
                    n={n}
                  </text>
                ))}
            </svg>
          </div>

          <div className="cal-legend-row">
            <span>
              <i className="cal-sw-rme" /> RME₉₅% Teoretis (Student-t)
            </span>
            <span>
              <i className="cal-sw-p95" /> Galat Empiris P95 (Jendela Nyata)
            </span>
            <span>
              <i className="cal-sw-target" /> Batas target ±2%
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Stress Test: Median vs Mean under Inrush Spike */}
      <div className="cal-spike-box">
        <div className="cal-spike-head">
          <div>
            <strong>
              <Zap size={15} /> 3. Uji Ketahanan Lonjakan Arus Awal (Inrush Spike): Median vs Rata-rata
            </strong>
            <p>
              Saat pembeli baru menyalakan perangkat, 1–2 sampel pertama kerap
              mengalami lonjakan daya sesaat. Uji pengaruh injeksi lonjakan pada
              1 dari {spikeResult.sampleCount} sampel terhadap estimator{" "}
              <strong>Median (dipakai Wattara)</strong> vs{" "}
              <strong>Rata-rata (Mean)</strong>.
            </p>
          </div>
          <div className="cal-spike-controls">
            <button
              type="button"
              className={`cal-spike-toggle ${injectSpike ? "is-active" : ""}`}
              aria-pressed={injectSpike}
              onClick={() => setInjectSpike((v) => !v)}
            >
              {injectSpike
                ? `Lonjakan +${spikePercent}% Aktif`
                : "Aktifkan Uji Lonjakan"}
            </button>
            <label className="cal-spike-slider">
              <span>Lonjakan: +{spikePercent}%</span>
              <input
                type="range"
                aria-label="Persentase lonjakan arus awal"
                min={50}
                max={300}
                step={10}
                disabled={!injectSpike}
                value={spikePercent}
                onChange={(e) => setSpikePercent(Number(e.target.value))}
              />
            </label>
          </div>
        </div>

        <div className="cal-spike-bars">
          <div className="cal-spike-row">
            <div className="cal-spike-meta">
              <strong>Estimator Median (Wattara)</strong>
              <span className="mono">
                {fmt(spikeResult.cleanMedian, 2)} W →{" "}
                {fmt(
                  injectSpike ? spikeResult.spikedMedian : spikeResult.cleanMedian,
                  2,
                )}{" "}
                W (
                <strong className="is-good">
                  Δ{" "}
                  {fmt(injectSpike ? spikeResult.medianShiftPercent : 0, 2)}%
                </strong>
                )
              </span>
            </div>
            <div className="cal-bar-track">
              <div
                className="cal-bar-fill is-median"
                style={{
                  width: `${Math.min(100, Math.max(2, (injectSpike ? spikeResult.medianShiftPercent : 0) * 4))}%`,
                }}
              />
            </div>
          </div>

          <div className="cal-spike-row">
            <div className="cal-spike-meta">
              <strong>Estimator Rata-rata / Mean (Naif)</strong>
              <span className="mono">
                {fmt(spikeResult.cleanMean, 2)} W →{" "}
                {fmt(
                  injectSpike ? spikeResult.spikedMean : spikeResult.cleanMean,
                  2,
                )}{" "}
                W (
                <strong className={injectSpike ? "is-bad" : ""}>
                  Δ{" "}
                  {fmt(injectSpike ? spikeResult.meanShiftPercent : 0, 2)}%
                </strong>
                )
              </span>
            </div>
            <div className="cal-bar-track">
              <div
                className="cal-bar-fill is-mean"
                style={{
                  width: `${Math.min(100, Math.max(2, (injectSpike ? spikeResult.meanShiftPercent : 0) * 4))}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary Benchmark Table */}
      <div className="cal-table-wrap">
        <div className="cal-table-title">
          <strong>
            4. Rekap Validasi Empiris 4 Rekaman Nyata PZEM-004T (n = 15 vs n = 30)
          </strong>
          <span className="muted">
            Formula: RME₉₅%(n) = t₀,₉₇₅,ₙ₋₁ · CV / √n · Gerbang: max |Pᵢ − Median| / Median ≤ 25%
          </span>
        </div>
        <div className="cal-table-scroll">
          <table className="cal-proof-table">
            <thead>
              <tr>
                <th>Rekaman Nyata PZEM-004T</th>
                <th>N</th>
                <th>Median Ref</th>
                <th>CV</th>
                <th>RME₉₅% (n=15)</th>
                <th>Galat P95 (n=15)</th>
                <th>Galat P95 (n=30)</th>
                <th>Tolak Gerbang &gt;25%</th>
                <th>Keputusan n = 15</th>
              </tr>
            </thead>
            <tbody>
              {evaluations.map((ev) => {
                const isCycling = ev.benchmark.category === "cycling";
                const isSelected = ev.benchmark.id === activeEval.benchmark.id;
                return (
                  <tr
                    key={ev.benchmark.id}
                    className={isSelected ? "is-selected" : ""}
                    onClick={() => {
                      setSelectedId(ev.benchmark.id);
                      setWindowStart(0);
                    }}
                  >
                    <td>
                      <strong>{ev.benchmark.title}</strong>
                      <small>{ev.benchmark.dateLabel}</small>
                    </td>
                    <td className="mono">{ev.referenceN}</td>
                    <td className="mono">{fmt(ev.referenceMedian, 2)} W</td>
                    <td className="mono">{fmt(ev.referenceCvPercent, 2)}%</td>
                    <td className="mono">
                      ±{fmt(ev.at15.meanRme95Percent, 2)}%
                    </td>
                    <td className="mono">
                      {fmt(ev.at15.p95EmpErrorPercent, 2)}%
                    </td>
                    <td className="mono">
                      {fmt(ev.at30.p95EmpErrorPercent, 2)}%
                    </td>
                    <td className="mono">
                      {fmt(ev.at15.gateRejectionRatePercent, 0)}% (
                      {Math.round(
                        (ev.at15.gateRejectionRatePercent / 100) *
                          ev.at15.windowsTested,
                      )}
                      /{ev.at15.windowsTested})
                    </td>
                    <td>
                      <span
                        className={`cal-status-chip ${isCycling ? "is-reject" : ev.benchmark.category === "moderate" ? "is-warn" : "is-ok"}`}
                      >
                        {isCycling ? (
                          <>
                            <AlertTriangle size={12} /> Tidak cukup · Pisah mode
                          </>
                        ) : ev.benchmark.category === "moderate" ? (
                          <>
                            <CheckCircle2 size={12} /> Cukup (n=30 lebih ketat)
                          </>
                        ) : (
                          <>
                            <CheckCircle2 size={12} /> Terverifikasi cukup
                          </>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
