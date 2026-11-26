import { KOS_APPLIANCES } from "./apiConfig";
import type { LoadFit } from "./loadSolver";

export interface GroundTruthSample {
  id: string;
  timestamp: string;
  scenario: string;
  powerWatt: number;
  voltageVolt: number;
  currentAmpere: number;
  pf: number;
  /** Appliance IDs truly ON according to the user's ground truth */
  actualActiveIds: string[];
  /** Appliance IDs predicted ON by the solver */
  predictedActiveIds: string[];
  /** Appliance IDs flagged uncertain/ambiguous by the solver */
  uncertainIds: string[];
  quality: LoadFit["quality"];
  residualWatt: number;
}

export interface ApplianceEvalMetrics {
  id: string;
  name: string;
  color: string;
  tp: number;
  fp: number;
  fn: number;
  tn: number;
  precision: number;
  recall: number;
  f1: number;
  accuracy: number;
  support: number;
}

export interface GroundTruthReport {
  totalSamples: number;
  exactMatchCount: number;
  exactMatchRatePct: number;
  ambiguousSampleCount: number;
  ambiguousRatePct: number;
  unknownSampleCount: number;
  unknownRatePct: number;
  meanResidualWatt: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  perAppliance: ApplianceEvalMetrics[];
}

export function evaluateGroundTruth(
  samples: GroundTruthSample[],
): GroundTruthReport {
  const totalSamples = samples.length;
  let exactMatchCount = 0;
  let ambiguousSampleCount = 0;
  let unknownSampleCount = 0;
  let residualSum = 0;

  const counts = Object.fromEntries(
    KOS_APPLIANCES.map((a) => [a.id, { tp: 0, fp: 0, fn: 0, tn: 0 }]),
  );

  for (const sample of samples) {
    const actual = new Set(sample.actualActiveIds);
    const predicted = new Set(sample.predictedActiveIds);
    if (sample.quality === "ambiguous") ambiguousSampleCount++;
    if (sample.quality === "unknown") unknownSampleCount++;
    residualSum += Math.max(0, sample.residualWatt);

    let exact = true;
    for (const app of KOS_APPLIANCES) {
      const isActual = actual.has(app.id);
      const isPred = predicted.has(app.id);
      if (isActual !== isPred) exact = false;
      if (isActual && isPred) counts[app.id].tp++;
      else if (!isActual && isPred) counts[app.id].fp++;
      else if (isActual && !isPred) counts[app.id].fn++;
      else counts[app.id].tn++;
    }
    if (exact) exactMatchCount++;
  }

  const perAppliance: ApplianceEvalMetrics[] = KOS_APPLIANCES.map((app) => {
    const { tp, fp, fn, tn } = counts[app.id];
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 =
      precision + recall > 0
        ? (2 * precision * recall) / (precision + recall)
        : 0;
    const accuracy = totalSamples > 0 ? (tp + tn) / totalSamples : 0;
    return {
      id: app.id,
      name: app.name,
      color: app.color,
      tp,
      fp,
      fn,
      tn,
      precision,
      recall,
      f1,
      accuracy,
      support: tp + fn,
    };
  });

  const evaluated = perAppliance.filter((m) => m.support > 0 || m.fp > 0);
  const denom = evaluated.length || 1;
  const macroPrecision =
    evaluated.reduce((sum, m) => sum + m.precision, 0) / denom;
  const macroRecall = evaluated.reduce((sum, m) => sum + m.recall, 0) / denom;
  const macroF1 = evaluated.reduce((sum, m) => sum + m.f1, 0) / denom;

  return {
    totalSamples,
    exactMatchCount,
    exactMatchRatePct:
      totalSamples > 0 ? (exactMatchCount / totalSamples) * 100 : 0,
    ambiguousSampleCount,
    ambiguousRatePct:
      totalSamples > 0 ? (ambiguousSampleCount / totalSamples) * 100 : 0,
    unknownSampleCount,
    unknownRatePct:
      totalSamples > 0 ? (unknownSampleCount / totalSamples) * 100 : 0,
    meanResidualWatt: totalSamples > 0 ? residualSum / totalSamples : 0,
    macroPrecision,
    macroRecall,
    macroF1,
    perAppliance,
  };
}

export function groundTruthToCsv(samples: GroundTruthSample[]): string {
  const header = [
    "timestamp",
    "scenario",
    "power_w",
    "voltage_v",
    "current_a",
    "pf",
    "quality",
    "residual_w",
    "actual_active",
    "predicted_active",
    "uncertain",
  ].join(",");
  const escape = (val: string) =>
    /[",\n]/.test(val) ? `"${val.replaceAll('"', '""')}"` : val;
  const rows = samples.map((s) =>
    [
      s.timestamp,
      escape(s.scenario),
      s.powerWatt.toFixed(2),
      s.voltageVolt.toFixed(1),
      s.currentAmpere.toFixed(3),
      s.pf.toFixed(2),
      s.quality,
      s.residualWatt.toFixed(2),
      escape(s.actualActiveIds.join(";")),
      escape(s.predictedActiveIds.join(";")),
      escape(s.uncertainIds.join(";")),
    ].join(","),
  );
  return [header, ...rows].join("\n");
}
