"use client";

import { useMemo, useState } from "react";
import { Compass, Grid3X3, GitCompare, Sparkles } from "lucide-react";
import { KOS_APPLIANCES } from "@/lib/apiConfig";
import { DEFAULT_SIGNATURES } from "@/lib/loadSolver";
import {
  analyzeDictionaryMatrix,
  compareSolvers,
  nominalPerAppliance,
} from "@/lib/linearAlgebraAnalysis";

interface PresetScenario {
  id: string;
  label: string;
  hint: string;
  power: number;
  pf: number;
}

const PRESETS: PresetScenario[] = [
  {
    id: "kipas-laptop",
    label: "Kipas + Laptop",
    hint: "94 W · PF 0,93",
    power: 94,
    pf: 0.93,
  },
  {
    id: "setrika-termostat",
    label: "Setrika termostat",
    hint: "215 W · PF 0,96",
    power: 215,
    pf: 0.96,
  },
  {
    id: "setrika-panas",
    label: "Setrika + Laptop",
    hint: "365 W · PF 0,98",
    power: 365,
    pf: 0.98,
  },
  {
    id: "ambigu-charger",
    label: "Ambigu (HP / Laptop)",
    hint: "22 W · PF 0,91",
    power: 22,
    pf: 0.91,
  },
  {
    id: "unknown-load",
    label: "Beban tak dikenal",
    hint: "950 W · PF 0,88",
    power: 950,
    pf: 0.88,
  },
];

const fmt = (val: number, digits = 2) =>
  Number.isFinite(val)
    ? val.toLocaleString("id-ID", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
    : "∞";

export default function LinearAlgebraLab() {
  const [power, setPower] = useState(215);
  const [pf, setPf] = useState(0.96);
  const [matrixScope, setMatrixScope] = useState<"nominal" | "all">("nominal");
  const [activePreset, setActivePreset] = useState<string>("setrika-termostat");

  const apparent = useMemo(() => (pf > 0 ? power / pf : power), [power, pf]);
  const nonActive = useMemo(
    () => Math.sqrt(Math.max(0, apparent * apparent - power * power)),
    [apparent, power],
  );

  const comparison = useMemo(
    () => compareSolvers({ power, apparent, pf }, DEFAULT_SIGNATURES, 50),
    [power, apparent, pf],
  );

  const matrixAnalysis = useMemo(
    () =>
      analyzeDictionaryMatrix(
        matrixScope === "nominal" ? nominalPerAppliance() : DEFAULT_SIGNATURES,
      ),
    [matrixScope],
  );

  // Build 2D vector space geometry (P on X-axis, D on Y-axis)
  const vectorPlot = useMemo(() => {
    const trace = comparison.boundedNnls;
    const isUnknown = trace.fit.quality === "unknown";
    const steps: {
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      label: string;
      power: number;
    }[] = [];

    let curP = 0;
    let curD = 0;
    if (!isUnknown) {
      for (const sig of trace.signatures) {
        const assignedP = trace.fit.powers[sig.applianceId] ?? 0;
        if (assignedP <= 0) continue;
        const ratio = sig.power > 0 ? assignedP / sig.power : 0;
        const assignedD = sig.nonActive * ratio;
        const app = KOS_APPLIANCES.find((a) => a.id === sig.applianceId);
        steps.push({
          x1: curP,
          y1: curD,
          x2: curP + assignedP,
          y2: curD + assignedD,
          color: app?.color ?? "#84918e",
          label: `${app?.name ?? sig.applianceId} (${sig.mode})`,
          power: assignedP,
        });
        curP += assignedP;
        curD += assignedD;
      }
    }

    const basisList = nominalPerAppliance().map((sig) => {
      const app = KOS_APPLIANCES.find((a) => a.id === sig.applianceId);
      return {
        id: sig.applianceId,
        name:
          app?.id === "pompa_galon_standby"
            ? "Pompa"
            : (app?.name ?? sig.applianceId)
                .replace("Charger ", "")
                .replace("Kipas Angin", "Kipas")
                .replace("Setrika Listrik", "Setrika"),
        color: app?.color ?? "#84918e",
        p: sig.power,
        d: sig.nonActive,
      };
    });

    const maxP = Math.max(
      120,
      power * 1.15,
      curP * 1.15,
      ...basisList.map((b) => (b.p <= Math.max(power * 1.6, 120) ? b.p * 1.08 : 0)),
    );
    const maxD = Math.max(
      40,
      nonActive * 1.25,
      curD * 1.25,
      ...basisList.map((b) => b.d * 1.2),
    );

    return { steps, curP, curD, maxP, maxD, basisList, isUnknown };
  }, [comparison.boundedNnls, power, nonActive]);

  // SVG plot coordinates helper
  const W = 520;
  const H = 290;
  const pad = { left: 54, right: 24, top: 22, bottom: 44 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const sx = (val: number) =>
    pad.left + Math.min(1, Math.max(0, val / vectorPlot.maxP)) * plotW;
  const sy = (val: number) =>
    H - pad.bottom - Math.min(1, Math.max(0, val / vectorPlot.maxD)) * plotH;

  // Convergence SVG curve for Lee-Seung Frobenius norm
  const convergenceSvg = useMemo(() => {
    const iters = comparison.leeSeung.iterations;
    const maxErr = Math.max(1e-6, ...iters.map((it) => it.frobeniusNorm));
    const cw = 480;
    const ch = 176;
    const cp = { l: 50, r: 16, t: 16, b: 32 };
    const innerW = cw - cp.l - cp.r;
    const innerH = ch - cp.t - cp.b;
    const pts = iters
      .map((it, idx) => {
        const x = cp.l + (idx / Math.max(1, iters.length - 1)) * innerW;
        const y = ch - cp.b - (it.frobeniusNorm / maxErr) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    return { cw, ch, cp, maxErr, pts, first: iters[0], last: iters.at(-1) };
  }, [comparison.leeSeung.iterations]);

  const boundedActiveCount = Object.values(
    comparison.boundedNnls.fit.powers,
  ).filter((w) => w >= 1).length;

  return (
    <div className="alin-lab">
      {/* 1. Interactive 2D Vector Space & Solver Sandbox */}
      <section className="panel alin-lab-panel" aria-label="Lab Geometri Vektor 2D">
        <div className="panel-heading">
          <div>
            <span className="overline">
              <Compass size={12} /> LAB INTERAKTIF ALJABAR LINIER
            </span>
            <h2>Geometri Ruang Vektor 2D (P, D) &amp; Uji Solver</h2>
          </div>
          <span className="muted">
            v = [P, D] ∈ ℝ₊² · Proyeksi Nonnegatif
          </span>
        </div>

        <p className="panel-note">
          Pilih skenario nyata kos atau geser parameter daya dan faktor daya untuk
          melihat bagaimana vektor pengukuran <strong>v = [P, D]</strong>{" "}
          disusun ulang sebagai kombinasi linier nonnegatif dari vektor basis{" "}
          <strong>hₖ ∈ H</strong>, lengkap dengan vektor residual{" "}
          <strong>r = v − v̂</strong>.
        </p>

        {/* Preset pills */}
        <div className="alin-presets" role="group" aria-label="Skenario uji cepat">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={activePreset === preset.id}
              onClick={() => {
                setActivePreset(preset.id);
                setPower(preset.power);
                setPf(preset.pf);
              }}
            >
              <strong>{preset.label}</strong>
              <small>{preset.hint}</small>
            </button>
          ))}
        </div>

        {/* Sliders */}
        <div className="alin-controls">
          <label>
            <div>
              <span>Daya Aktif P</span>
              <strong className="mono">{fmt(power, 1)} W</strong>
            </div>
            <input
              type="range"
              aria-label="Daya aktif P"
              min={1}
              max={1000}
              step={1}
              value={power}
              onChange={(e) => {
                setActivePreset("");
                setPower(Number(e.target.value));
              }}
            />
          </label>

          <label>
            <div>
              <span>Faktor Daya (cos φ)</span>
              <strong className="mono">{fmt(pf, 2)}</strong>
            </div>
            <input
              type="range"
              aria-label="Faktor daya cos phi"
              min={0.35}
              max={1.0}
              step={0.01}
              value={pf}
              onChange={(e) => {
                setActivePreset("");
                setPf(Number(e.target.value));
              }}
            />
          </label>

          <div className="alin-derived-vector">
            <span>Vektor observasi v</span>
            <code className="mono">
              [{fmt(power, 1)} W, {fmt(nonActive, 1)} VA]
            </code>
            <small>S = {fmt(apparent, 1)} VA</small>
          </div>
        </div>

        <div className="alin-vector-grid">
          {/* 2D Vector Space SVG */}
          <div className="alin-plot-card">
            <div className="alin-plot-caption">
              <span>Bidang Fitur (P, D) — Penjumlahan Vektor Head-to-Tail</span>
              <span className={`alin-quality-pill quality-${comparison.boundedNnls.fit.quality}`}>
                {comparison.boundedNnls.fit.quality === "matched"
                  ? "Cocok"
                  : comparison.boundedNnls.fit.quality === "ambiguous"
                    ? "Ambigu"
                    : comparison.boundedNnls.fit.quality === "unknown"
                      ? "Tak Dikenali"
                      : "Idle"}
              </span>
            </div>

            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label={`Plot ruang vektor 2D untuk P=${power} W dan D=${nonActive.toFixed(1)} VA`}
              className="alin-vector-svg"
            >
              <defs>
                <marker
                  id="arrow-residual"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--danger)" />
                </marker>
              </defs>

              {/* Grid lines */}
              {[0.25, 0.5, 0.75, 1].map((t) => (
                <g key={t}>
                  <line
                    x1={pad.left}
                    y1={sy(vectorPlot.maxD * t)}
                    x2={W - pad.right}
                    y2={sy(vectorPlot.maxD * t)}
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1={sx(vectorPlot.maxP * t)}
                    y1={pad.top}
                    x2={sx(vectorPlot.maxP * t)}
                    y2={H - pad.bottom}
                    stroke="var(--border-subtle)"
                    strokeDasharray="3 4"
                  />
                  <text
                    x={pad.left - 8}
                    y={sy(vectorPlot.maxD * t) + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-muted)"
                    className="mono"
                  >
                    {Math.round(vectorPlot.maxD * t)}
                  </text>
                  <text
                    x={sx(vectorPlot.maxP * t)}
                    y={H - pad.bottom + 16}
                    textAnchor="middle"
                    fontSize="10"
                    fill="var(--text-muted)"
                    className="mono"
                  >
                    {Math.round(vectorPlot.maxP * t)}
                  </text>
                </g>
              ))}

              {/* Axes */}
              <path
                d={`M ${pad.left} ${pad.top} V ${H - pad.bottom} H ${W - pad.right}`}
                stroke="var(--border-default)"
                strokeWidth="1.5"
                fill="none"
              />
              <text
                x={W - pad.right}
                y={H - 8}
                textAnchor="end"
                fontSize="11"
                fill="var(--text-secondary)"
              >
                Daya Aktif P (Watt) →
              </text>
              <text
                x={pad.left + 6}
                y={pad.top + 8}
                textAnchor="start"
                fontSize="11"
                fill="var(--text-secondary)"
              >
                ↑ Daya Nonaktif D (VA)
              </text>

              {/* Reference basis rays (h_k from origin) */}
              {vectorPlot.basisList.map((b) => {
                if (b.p > vectorPlot.maxP * 1.02) return null;
                return (
                  <g key={b.id} opacity={0.4}>
                    <line
                      x1={sx(0)}
                      y1={sy(0)}
                      x2={sx(b.p)}
                      y2={sy(b.d)}
                      stroke={b.color}
                      strokeWidth="1.25"
                      strokeDasharray="2 3"
                    />
                    <circle cx={sx(b.p)} cy={sy(b.d)} r="2.5" fill={b.color} />
                    <text
                      x={sx(b.p) + 5}
                      y={sy(b.d) - 4}
                      fontSize="9.5"
                      fill="var(--text-muted)"
                    >
                      h({b.name})
                    </text>
                  </g>
                );
              })}

              {/* Head-to-tail winning vector chain (w_k * h_k) */}
              {vectorPlot.steps.map((st, idx) => (
                <g key={idx}>
                  <line
                    x1={sx(st.x1)}
                    y1={sy(st.y1)}
                    x2={sx(st.x2)}
                    y2={sy(st.y2)}
                    stroke={st.color}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={sx(st.x2)}
                    cy={sy(st.y2)}
                    r="3.5"
                    fill={st.color}
                    stroke="var(--bg-surface)"
                    strokeWidth="1.5"
                  />
                </g>
              ))}

              {/* Residual vector r = v - v_hat */}
              {Math.hypot(power - vectorPlot.curP, nonActive - vectorPlot.curD) >
                1.5 && (
                <line
                  x1={sx(vectorPlot.curP)}
                  y1={sy(vectorPlot.curD)}
                  x2={sx(power)}
                  y2={sy(nonActive)}
                  stroke="var(--danger)"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrow-residual)"
                />
              )}

              {/* Observation vector v */}
              <circle
                cx={sx(power)}
                cy={sy(nonActive)}
                r="6"
                fill="var(--accent)"
                stroke="var(--bg-surface)"
                strokeWidth="2"
              />
              <text
                x={Math.min(W - pad.right - 52, sx(power) + 10)}
                y={Math.max(pad.top + 14, sy(nonActive) - 8)}
                fontSize="11"
                fontWeight="650"
                fill="var(--text-primary)"
                className="mono"
                data-no-translate="true"
              >
                v ({fmt(power, 0)}, {fmt(nonActive, 0)})
              </text>
            </svg>

            <div className="alin-plot-legend">
              <span>
                <i style={{ background: "var(--accent)" }} /> Observasi sensor v
              </span>
              {vectorPlot.steps.map((st, idx) => (
                <span key={idx}>
                  <i style={{ background: st.color }} /> {st.label}:{" "}
                  {fmt(st.power, 1)} W
                </span>
              ))}
              {Math.hypot(power - vectorPlot.curP, nonActive - vectorPlot.curD) >
                1.5 && (
                <span>
                  <i style={{ background: "var(--danger)" }} /> Residual r (
                  {fmt(comparison.boundedNnls.fit.residualWatt, 1)} W)
                </span>
              )}
            </div>
          </div>

          {/* Top-5 Candidates & Algebraic Score */}
          <div className="alin-candidates-card">
            <h3>Peringkat Kandidat Solver (Skor J)</h3>
            <p className="muted">
              J = ‖v − wH‖₂² + 0,9·|S| + penalti deviasi. Kandidat dengan error²
              &gt; 9 ditolak sebagai residual.
            </p>
            <div className="alin-candidate-list">
              {comparison.boundedNnls.candidates.map((cand, idx) => (
                <div
                  key={idx}
                  className={`alin-candidate-row ${idx === 0 ? "is-best" : ""}`}
                >
                  <div>
                    <strong>
                      {idx + 1}. {cand.name}
                    </strong>
                    <small className="mono">
                      |S| = {cand.count} · Error² = {fmt(cand.errorSquared, 3)}
                    </small>
                  </div>
                  <span className="mono alin-score-badge">
                    J = {fmt(cand.score, 2)}
                  </span>
                </div>
              ))}
            </div>
            {comparison.boundedNnls.fit.alternatives.length > 0 && (
              <p className="alin-ambiguity-note">
                <strong>Alternatif ambigu dekat:</strong>{" "}
                {comparison.boundedNnls.fit.alternatives.join(" · ")}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 2. Matrix H Diagnostics: Rank, SVD, Gram Matrix & Cosine Similarity Heatmap */}
      <section
        className="panel alin-lab-panel"
        aria-label="Analisis Matriks Kamus H dan Kemiripan Kosinus"
      >
        <div className="panel-heading">
          <div>
            <span className="overline">
              <Grid3X3 size={12} /> ANALISIS STRUKTUR MATRIKS H
            </span>
            <h2>Kemiripan Kosinus (cos θ), Rank, &amp; Singular Values</h2>
          </div>
          <div className="history-share-controls" role="group" aria-label="Cakupan matriks H">
            <button
              type="button"
              aria-pressed={matrixScope === "nominal"}
              onClick={() => setMatrixScope("nominal")}
            >
              5 Perangkat (5×2)
            </button>
            <button
              type="button"
              aria-pressed={matrixScope === "all"}
              onClick={() => setMatrixScope("all")}
            >
              Semua Mode ({DEFAULT_SIGNATURES.length}×2)
            </button>
          </div>
        </div>

        {/* Linear Algebra Properties Strip */}
        <div className="alin-matrix-kpis">
          <div>
            <span>Dimensi Matriks H</span>
            <strong className="mono">
              {matrixAnalysis.basisCount} × {matrixAnalysis.featureCount}
            </strong>
            <small>Baris = basis, Kolom = [P, D]</small>
          </div>
          <div>
            <span>Rank &amp; Nullity</span>
            <strong className="mono">
              rank = {matrixAnalysis.numericalRank} · nullity ={" "}
              {matrixAnalysis.nullity}
            </strong>
            <small>Sistem underdetermined (K &gt; M)</small>
          </div>
          <div>
            <span>Singular Values (σ₁, σ₂)</span>
            <strong className="mono">
              {fmt(matrixAnalysis.singularValues[0], 1)} ,{" "}
              {fmt(matrixAnalysis.singularValues[1], 1)}
            </strong>
            <small>Dari eigen HᵀH (2×2)</small>
          </div>
          <div>
            <span>Condition Number κ(H)</span>
            <strong className="mono">
              {fmt(matrixAnalysis.conditionNumber, 2)}
            </strong>
            <small>σ₁ / σ₂ (sensitivitas numerik)</small>
          </div>
        </div>

        {/* Cosine Similarity Heatmap */}
        <div className="alin-heatmap-wrap">
          <table className="alin-heatmap-table">
            <thead>
              <tr>
                <th>cos θ(hᵢ, hⱼ)</th>
                {matrixAnalysis.rows.map((r, i) => (
                  <th key={i} title={`${r.name} · ${r.mode}`}>
                    <span>{r.shortName}</span>
                    {matrixScope === "all" && <small>{r.power}W</small>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {matrixAnalysis.rows.map((row, i) => (
                <tr key={i}>
                  <th title={`${row.name} · ${row.mode}`}>
                    <i style={{ background: row.color }} />
                    <span>
                      {row.shortName}
                      {matrixScope === "all" ? ` (${row.power}W)` : ""}
                    </span>
                  </th>
                  {matrixAnalysis.cosineMatrix[i].map((cos, j) => {
                    const deg = matrixAnalysis.angleMatrixDeg[i][j];
                    const isDiag = i === j;
                    const highOverlap = !isDiag && cos >= 0.995;
                    const opacity = isDiag
                      ? 0.08
                      : Math.max(0.08, Math.min(0.65, (cos - 0.3) * 0.9));
                    return (
                      <td
                        key={j}
                        className={`mono ${isDiag ? "is-diag" : ""} ${highOverlap ? "is-overlap" : ""}`}
                        style={{
                          background: isDiag
                            ? "var(--bg-elevated)"
                            : highOverlap
                              ? `color-mix(in srgb, var(--warning) ${Math.round(opacity * 60)}%, transparent)`
                              : `color-mix(in srgb, var(--accent) ${Math.round(opacity * 55)}%, transparent)`,
                        }}
                        title={`cos θ = ${cos.toFixed(4)} | sudut = ${deg.toFixed(2)}° | hᵢ·hⱼ = ${matrixAnalysis.gramMatrix[i][j].toFixed(1)}`}
                      >
                        <strong>{cos.toFixed(3)}</strong>
                        <small>{deg.toFixed(1)}°</small>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {matrixAnalysis.mostSimilarPair && matrixAnalysis.mostOrthogonalPair && (
          <div className="alin-insight-pair">
            <div>
              <Sparkles size={15} />
              <p>
                <strong>Pasangan paling kolinear (sumber ambiguitas):</strong>{" "}
                {matrixAnalysis.rows[matrixAnalysis.mostSimilarPair.i].name} &amp;{" "}
                {matrixAnalysis.rows[matrixAnalysis.mostSimilarPair.j].name}{" "}
                memiliki{" "}
                <code className="mono" data-no-translate="true">
                  cos θ = {matrixAnalysis.mostSimilarPair.cosine.toFixed(4)}
                </code>{" "}
                (sudut hanya{" "}
                <code className="mono" data-no-translate="true">
                  {matrixAnalysis.mostSimilarPair.angleDeg.toFixed(2)}°
                </code>
                ). Keduanya hampir sejajar di ruang fitur [P, D], sehingga sulit
                dipisahkan tanpa kalibrasi daya atau data harmonisa.
              </p>
            </div>
            <div>
              <Compass size={15} />
              <p>
                <strong>Pasangan paling terpisah sudutnya:</strong>{" "}
                {matrixAnalysis.rows[matrixAnalysis.mostOrthogonalPair.i].name}{" "}
                &amp;{" "}
                {matrixAnalysis.rows[matrixAnalysis.mostOrthogonalPair.j].name}{" "}
                membentuk sudut{" "}
                <code className="mono" data-no-translate="true">
                  {matrixAnalysis.mostOrthogonalPair.angleDeg.toFixed(1)}°
                </code>{" "}
                (<code className="mono" data-no-translate="true">
                  cos θ = {matrixAnalysis.mostOrthogonalPair.cosine.toFixed(3)}
                </code>
                ), sehingga paling mudah dibedakan oleh vektor [P, D].
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 3. Solver Comparison: Bounded NNLS vs Lee-Seung NMF + Frobenius Convergence Curve */}
      <section
        className="panel alin-lab-panel"
        aria-label="Perbandingan Bounded NNLS dan Lee-Seung NMF"
      >
        <div className="panel-heading">
          <div>
            <span className="overline">
              <GitCompare size={12} /> PERBANDINGAN METODE NMF
            </span>
            <h2>Bounded NNLS (Wattara) vs Lee–Seung NMF Klasik</h2>
          </div>
          <span className="muted">
            Input sama: P = {fmt(power, 1)} W · D = {fmt(nonActive, 1)} VA
          </span>
        </div>

        <p className="panel-note">
          Aturan multiplikatif Lee–Seung (2001) menjamin penurunan monoton norma
          Frobenius <strong>‖V − WH‖_F</strong>, tetapi pada sistem{" "}
          <em>underdetermined</em> (5 beban, 2 fitur) hasilnya cenderung{" "}
          <strong>padat (dense)</strong> — menyebar daya ke semua 5 alat
          sekaligus. Solver Wattara menambahkan batasan mode &amp; penalti
          sparsitas agar solusi tetap realistis secara fisik.
        </p>

        <div className="alin-compare-grid">
          {/* Side-by-side allocation table */}
          <div className="alin-compare-table-wrap">
            <table className="alin-compare-table">
              <thead>
                <tr>
                  <th>Perangkat</th>
                  <th>Bounded NNLS (Wattara)</th>
                  <th>Lee–Seung (50 iter)</th>
                </tr>
              </thead>
              <tbody>
                {KOS_APPLIANCES.map((app) => {
                  const nnlsW = comparison.boundedNnls.fit.powers[app.id] ?? 0;
                  const lsW = comparison.leeSeung.powers[app.id] ?? 0;
                  return (
                    <tr key={app.id}>
                      <td>
                        <i style={{ background: app.color }} />
                        {app.name.replace(
                          "Charger Pompa Galon & Standby",
                          "Pompa & standby",
                        )}
                      </td>
                      <td className="mono">
                        <strong className={nnlsW >= 1 ? "is-on" : "muted"}>
                          {fmt(nnlsW, 1)} W
                        </strong>
                      </td>
                      <td className="mono">
                        <span className={lsW >= 1 ? "" : "muted"}>
                          {fmt(lsW, 1)} W
                        </span>
                      </td>
                    </tr>
                  );
                })}
                <tr className="alin-compare-summary">
                  <td>Residual &amp; Sparsitas</td>
                  <td className="mono">
                    <strong>{boundedActiveCount} alat aktif</strong> · res{" "}
                    {fmt(comparison.boundedNnls.fit.residualWatt, 1)} W
                  </td>
                  <td className="mono">
                    <strong>{comparison.leeSeung.activeCount} alat aktif</strong>{" "}
                    · ‖V−WH‖ = {fmt(comparison.leeSeung.finalFrobenius, 2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Frobenius Convergence Chart */}
          <div className="alin-convergence-card">
            <div className="alin-plot-caption">
              <span>Kurva Konvergensi ‖V − WH‖_F (Lee–Seung, 50 Iterasi)</span>
              <span className="mono muted">
                {fmt(convergenceSvg.first?.frobeniusNorm ?? 0, 1)} →{" "}
                {fmt(convergenceSvg.last?.frobeniusNorm ?? 0, 2)}
              </span>
            </div>
            <svg
              viewBox={`0 0 ${convergenceSvg.cw} ${convergenceSvg.ch}`}
              role="img"
              aria-label="Grafik penurunan norma Frobenius per iterasi Lee-Seung NMF"
              className="alin-convergence-svg"
            >
              {[0, 0.5, 1].map((t) => {
                const y =
                  convergenceSvg.ch -
                  convergenceSvg.cp.b -
                  t *
                    (convergenceSvg.ch -
                      convergenceSvg.cp.t -
                      convergenceSvg.cp.b);
                return (
                  <g key={t}>
                    <line
                      x1={convergenceSvg.cp.l}
                      y1={y}
                      x2={convergenceSvg.cw - convergenceSvg.cp.r}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={convergenceSvg.cp.l - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10"
                      fill="var(--text-muted)"
                      className="mono"
                    >
                      {fmt(convergenceSvg.maxErr * t, 0)}
                    </text>
                  </g>
                );
              })}
              <path
                d={`M ${convergenceSvg.cp.l} ${convergenceSvg.cp.t} V ${convergenceSvg.ch - convergenceSvg.cp.b} H ${convergenceSvg.cw - convergenceSvg.cp.r}`}
                stroke="var(--border-default)"
                fill="none"
              />
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={convergenceSvg.pts}
              />
              <text
                x={convergenceSvg.cp.l}
                y={convergenceSvg.ch - 8}
                fontSize="10"
                fill="var(--text-muted)"
                className="mono"
              >
                Iter 0
              </text>
              <text
                x={convergenceSvg.cw - convergenceSvg.cp.r}
                y={convergenceSvg.ch - 8}
                textAnchor="end"
                fontSize="10"
                fill="var(--text-muted)"
                className="mono"
              >
                Iter 50 →
              </text>
            </svg>
            <p className="muted" style={{ marginTop: "8px" }}>
              Error Frobenius turun monoton sesuai Teorema Lee–Seung (2001), namun
              tanpa regularisasi spasitas solusinya membagi daya ke seluruh{" "}
              {comparison.leeSeung.activeCount} basis sekaligus.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
