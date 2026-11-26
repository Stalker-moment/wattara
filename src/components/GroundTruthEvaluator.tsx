"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckSquare, Download, FileSpreadsheet, Play, Square, Trash2 } from "lucide-react";
import { KOS_APPLIANCES } from "@/lib/apiConfig";
import {
  evaluateGroundTruth,
  groundTruthToCsv,
  type GroundTruthSample,
} from "@/lib/groundTruthEval";
import type { RealtimeAnalysis } from "@/types/alin";

const GT_STORAGE_KEY = "wattara-ground-truth-v1";

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

export default function GroundTruthEvaluator({
  live,
  data,
}: {
  live: boolean;
  data: RealtimeAnalysis | null;
}) {
  const [samples, setSamples] = useState<GroundTruthSample[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(GT_STORAGE_KEY) || "[]",
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [actualIds, setActualIds] = useState<string[]>(["kipas_angin"]);
  const [scenario, setScenario] = useState("Uji kombinasi nyata");
  const [autoRecord, setAutoRecord] = useState(false);
  const [feedback, setFeedback] = useState("");
  const lastRecordedTs = useRef("");

  useEffect(() => {
    try {
      window.localStorage.setItem(GT_STORAGE_KEY, JSON.stringify(samples));
    } catch {
      // ignore storage quota errors
    }
  }, [samples]);

  function makeSample(current: RealtimeAnalysis): GroundTruthSample {
    const predictedActiveIds = current.estimatedAppliances
      .filter((a) => a.estimatedWatt >= 1 && current.inference?.quality !== "unknown")
      .map((a) => a.id);
    return {
      id: `${current.timestamp}-${Date.now()}`,
      timestamp: current.timestamp,
      scenario: scenario.trim() || "Tanpa nama skenario",
      powerWatt: current.telemetry.powerWatt,
      voltageVolt: current.telemetry.voltageVolt,
      currentAmpere: current.telemetry.currentAmpere,
      pf: current.telemetry.powerFactor,
      actualActiveIds: [...actualIds],
      predictedActiveIds,
      uncertainIds: current.inference?.uncertain ?? [],
      quality: current.inference?.quality ?? "unknown",
      residualWatt: current.inference?.residualWatt ?? 0,
    };
  }

  // Auto-record whenever a fresh timestamp arrives while autoRecord is active
  useEffect(() => {
    if (!autoRecord || !live || !data?.timestamp) return;
    if (data.timestamp === lastRecordedTs.current) return;
    lastRecordedTs.current = data.timestamp;
    const sample = makeSample(data);
    const timer = setTimeout(() => {
      setSamples((prev) => [...prev, sample].slice(-500));
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRecord, live, data?.timestamp]);

  const report = useMemo(() => evaluateGroundTruth(samples), [samples]);

  function toggleActual(id: string) {
    setActualIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function recordSingle() {
    if (!live || !data) return;
    lastRecordedTs.current = data.timestamp;
    const next = makeSample(data);
    setSamples((prev) => [...prev, next].slice(-500));
    setFeedback(
      `Sampel dicatat (${data.telemetry.powerWatt.toFixed(1)} W · ${actualIds.length} perangkat aktual).`,
    );
  }

  function exportJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      summary: report,
      samples,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "evaluasi-ground-truth-wattara.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const csv = groundTruthToCsv(samples);
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "evaluasi-ground-truth-wattara.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearSamples() {
    setAutoRecord(false);
    setSamples([]);
    setFeedback("Sesi evaluasi ground truth dikosongkan.");
  }

  return (
    <section
      id="validasi-ground-truth"
      className="panel gt-evaluator"
      aria-label="Validasi Ground Truth dan Confusion Matrix"
    >
      <div className="panel-heading">
        <div>
          <span className="overline">05 / EVALUASI GROUND TRUTH</span>
          <h2>Ukur Precision, Recall, &amp; F1-Score Nyata</h2>
        </div>
        <span className="muted">
          {samples.length} sampel berlabel tersimpan di browser
        </span>
      </div>

      <p className="panel-note">
        Centang perangkat yang <strong>benar-benar sedang menyala</strong> di
        kamar kos saat ini, lalu rekam sampel langsung dari sensor. Aplikasi akan
        membandingkan label aktual terhadap estimasi solver untuk menyusun{" "}
        <strong>Confusion Matrix</strong> (TP, FP, FN, TN) beserta tingkat
        ambiguitas — siap diekspor ke CSV/JSON untuk laporan tugas.
      </p>

      <div className="gt-controls">
        <div className="gt-checklist" role="group" aria-label="Perangkat aktual yang sedang menyala">
          {KOS_APPLIANCES.map((app) => {
            const checked = actualIds.includes(app.id);
            return (
              <button
                key={app.id}
                type="button"
                aria-pressed={checked}
                className={`gt-chip ${checked ? "is-checked" : ""}`}
                onClick={() => toggleActual(app.id)}
              >
                <i style={{ background: app.color }} />
                <span>
                  {app.name.replace(
                    "Charger Pompa Galon & Standby",
                    "Pompa & standby",
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <div className="gt-actions-row">
          <label className="gt-scenario-field">
            <span>Label skenario</span>
            <input
              type="text"
              value={scenario}
              maxLength={80}
              onChange={(e) => setScenario(e.target.value)}
              placeholder="Contoh: Kipas + Laptop mengisi"
            />
          </label>

          <div className="gt-buttons">
            <button
              type="button"
              className="accent-button"
              disabled={!live || !data}
              onClick={recordSingle}
            >
              <CheckSquare size={14} /> Catat 1 sampel
            </button>
            <button
              type="button"
              className={autoRecord ? "gt-recording-btn" : ""}
              disabled={!live && !autoRecord}
              onClick={() => setAutoRecord((v) => !v)}
            >
              {autoRecord ? <Square size={14} /> : <Play size={14} />}{" "}
              {autoRecord ? "Hentikan rekam otomatis" : "Rekam otomatis"}
            </button>
            <button
              type="button"
              disabled={!samples.length}
              onClick={exportCsv}
              title="Unduh dataset berlabel dalam format CSV"
            >
              <FileSpreadsheet size={14} /> CSV
            </button>
            <button
              type="button"
              disabled={!samples.length}
              onClick={exportJson}
              title="Unduh ringkasan metrik dan sampel dalam format JSON"
            >
              <Download size={14} /> JSON
            </button>
            <button
              type="button"
              disabled={!samples.length}
              onClick={clearSamples}
              title="Hapus semua sampel uji"
            >
              <Trash2 size={14} /> Kosongkan
            </button>
          </div>
        </div>

        {feedback && <p className="gt-feedback">{feedback}</p>}
      </div>

      {samples.length > 0 && (
        <>
          <div className="alin-matrix-kpis gt-kpis">
            <div>
              <span>Macro F1-Score</span>
              <strong className="mono">{pct(report.macroF1)}</strong>
              <small>
                P: {pct(report.macroPrecision)} · R: {pct(report.macroRecall)}
              </small>
            </div>
            <div>
              <span>Exact Match (Semua Alat)</span>
              <strong className="mono">
                {report.exactMatchRatePct.toFixed(1)}%
              </strong>
              <small>
                {report.exactMatchCount} / {report.totalSamples} sampel
              </small>
            </div>
            <div>
              <span>Tingkat Ambiguitas</span>
              <strong className="mono">
                {report.ambiguousRatePct.toFixed(1)}%
              </strong>
              <small>{report.ambiguousSampleCount} sampel ambigu</small>
            </div>
            <div>
              <span>Rata-rata Residual</span>
              <strong className="mono">
                {report.meanResidualWatt.toFixed(1)} W
              </strong>
              <small>{report.unknownSampleCount} tak dikenali</small>
            </div>
          </div>

          <div className="gt-table-wrap">
            <table className="gt-table">
              <thead>
                <tr>
                  <th>Perangkat</th>
                  <th>TP</th>
                  <th>FP</th>
                  <th>FN</th>
                  <th>TN</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1-Score</th>
                </tr>
              </thead>
              <tbody>
                {report.perAppliance.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <i style={{ background: m.color }} />
                      {m.name.replace(
                        "Charger Pompa Galon & Standby",
                        "Pompa & standby",
                      )}
                    </td>
                    <td className="mono">{m.tp}</td>
                    <td className="mono">{m.fp}</td>
                    <td className="mono">{m.fn}</td>
                    <td className="mono">{m.tn}</td>
                    <td className="mono">{pct(m.precision)}</td>
                    <td className="mono">{pct(m.recall)}</td>
                    <td className="mono">
                      <strong>{pct(m.f1)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
