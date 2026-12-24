import { KOS_APPLIANCES } from "./apiConfig";

export interface CalibrationMeta {
  sampleCount: number;
  cvPercent: number;
  rme95Percent: number;
  spreadPercent: number;
}
export interface Signature {
  applianceId: string;
  mode: string;
  power: number;
  nonActive: number;
  tolerance: number;
  calibrated?: boolean;
  calibrationMeta?: CalibrationMeta;
}
export interface Measurement {
  power: number;
  apparent?: number;
  pf?: number;
}
export interface LoadFit {
  powers: Record<string, number>;
  uncertain: string[];
  residualWatt: number;
  error: number;
  alternatives: string[];
  quality: "matched" | "ambiguous" | "unknown" | "idle";
}
export interface SolverUpdate {
  sweep: number;
  coordinate: number;
  before: number;
  after: number;
  numerator: number;
  denominator: number;
  unconstrained: number;
  activations: number[];
  prediction: number[];
  errorSquared: number;
}
export interface SolverTrace {
  power: number;
  apparent: number;
  nonActive: number;
  hasElectrical: boolean;
  scales: number[];
  target: number[];
  signatures: Signature[];
  basis: number[][];
  updates: SolverUpdate[];
  candidates: {
    name: string;
    score: number;
    errorSquared: number;
    count: number;
  }[];
  rawPowers: Record<string, number>;
  fit: LoadFit;
}
// D = sqrt(S²-P²) is non-active power, not signed reactive Q for nonlinear SMPS.
// Fit P and D only: S is dependent, and must not be counted as a third independent feature.
export const DEFAULT_SIGNATURES: Signature[] = KOS_APPLIANCES.flatMap((a) => {
  const d = Math.sqrt(Math.max(0, a.nominalVA ** 2 - a.nominalWatt ** 2));
  const base = {
    applianceId: a.id,
    mode: "Nominal",
    power: a.nominalWatt,
    nonActive: d,
    tolerance: a.id === "setrika" ? 0.22 : 0.16,
  };
  if (a.id === "charger_laptop") {
    return [
      {
        ...base,
        mode: "Baterai penuh / ringan",
        power: 16,
        nonActive: (16 * d) / a.nominalWatt,
        tolerance: 0.35,
      },
      base,
      {
        ...base,
        mode: "Pengisian tinggi",
        power: 65,
        nonActive: (65 * d) / a.nominalWatt,
      },
    ];
  }
  if (a.id === "setrika") {
    return [
      {
        ...base,
        mode: "Siklus termostat",
        power: 200,
        nonActive: 10,
        tolerance: 0.32,
      },
      {
        ...base,
        mode: "Nominal",
        power: a.nominalWatt,
        nonActive: 15,
        tolerance: 0.25,
      },
      {
        ...base,
        mode: "Pemanasan tinggi",
        power: 440,
        nonActive: 20,
        tolerance: 0.20,
      },
    ];
  }
  return [base];
});
export function validSignatures(value: unknown): value is Signature[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 30 &&
    value.every(
      (s) =>
        s &&
        KOS_APPLIANCES.some((a) => a.id === s.applianceId) &&
        typeof s.mode === "string" &&
        s.mode.length <= 80 &&
        Number.isFinite(s.power) &&
        s.power >= 0.5 &&
        s.power <= 3000 &&
        Number.isFinite(s.nonActive) &&
        s.nonActive >= 0 &&
        s.nonActive <= 5000 &&
        Number.isFinite(s.tolerance) &&
        s.tolerance >= 0.02 &&
        s.tolerance <= 0.5 &&
        (s.calibrationMeta === undefined ||
          (typeof s.calibrationMeta === "object" &&
            s.calibrationMeta !== null &&
            Number.isFinite(s.calibrationMeta.sampleCount) &&
            s.calibrationMeta.sampleCount >= 1 &&
            Number.isFinite(s.calibrationMeta.cvPercent) &&
            s.calibrationMeta.cvPercent >= 0 &&
            Number.isFinite(s.calibrationMeta.rme95Percent) &&
            s.calibrationMeta.rme95Percent >= 0 &&
            Number.isFinite(s.calibrationMeta.spreadPercent) &&
            s.calibrationMeta.spreadPercent >= 0)),
    )
  );
}
export function solveLoad(
  measurement: Measurement,
  signatures = DEFAULT_SIGNATURES,
  onTrace?: (trace: SolverTrace) => void,
  temporalPriorIds?: ReadonlySet<string>,
): LoadFit {
  const p = Number.isFinite(measurement.power)
    ? Math.max(0, measurement.power)
    : 0;
  const hasElectrical =
    (Number.isFinite(measurement.apparent) &&
      measurement.apparent! >= p * 0.98) ||
    (Number.isFinite(measurement.pf) &&
      measurement.pf! > 0 &&
      measurement.pf! <= 1);
  const apparent =
    Number.isFinite(measurement.apparent) && measurement.apparent! >= p * 0.98
      ? measurement.apparent!
      : undefined;
  const pf =
    Number.isFinite(measurement.pf) &&
    measurement.pf! > 0 &&
    measurement.pf! <= 1
      ? measurement.pf!
      : 1;
  const s = Math.max(p, apparent ?? p / pf);
  const d = Math.sqrt(Math.max(0, s * s - p * p));
  const zero = Object.fromEntries(KOS_APPLIANCES.map((a) => [a.id, 0]));
  if (p < 1) {
    const fit: LoadFit = {
      powers: zero,
      uncertain: [],
      residualWatt: p,
      error: 0,
      alternatives: [],
      quality: "idle",
    };
    onTrace?.({
      power: p,
      apparent: s,
      nonActive: d,
      hasElectrical,
      scales: [Math.max(2, p * 0.025), Math.max(3, d * 0.08)],
      target: [0, 0],
      signatures: [],
      basis: [],
      updates: [],
      candidates: [],
      rawPowers: { ...zero },
      fit,
    });
    return fit;
  }
  const scale = [Math.max(2, p * 0.025), Math.max(6, Math.max(d * 0.12, p * 0.05))];
  const target = [p / scale[0], hasElectrical ? d / scale[1] : 0];
  const groups = KOS_APPLIANCES.map((a) =>
    signatures.filter((s) => s.applianceId === a.id),
  );
  const candidates: {
    powers: Record<string, number>;
    score: number;
    error: number;
    residual: number;
    ids: string[];
    signatures?: Signature[];
    basis?: number[][];
    updates?: SolverUpdate[];
  }[] = [];
  function fitCandidate(selected: Signature[]) {
    const basis = selected.map((s) => [
      s.power / scale[0],
      hasElectrical ? s.nonActive / scale[1] : 0,
    ]);
    const w = selected.map(() => 1);
    const updates: SolverUpdate[] | undefined = onTrace ? [] : undefined;
    // Box-constrained nonnegative least squares; H stays fixed to preserve identity.
    for (let iter = 0; iter < 45; iter++)
      for (let k = 0; k < w.length; k++) {
        const b = basis[k];
        let numerator = 0;
        for (let j = 0; j < 2; j++) {
          const others = basis.reduce(
            (sum, c, l) => sum + (l === k ? 0 : c[j] * w[l]),
            0,
          );
          numerator += b[j] * (target[j] - others);
        }
        const before = w[k];
        const denominator = b[0] ** 2 + b[1] ** 2;
        const unconstrained = numerator / denominator;
        w[k] = Math.max(
          1 - selected[k].tolerance,
          Math.min(1 + selected[k].tolerance, unconstrained),
        );
        if (updates) {
          const prediction = [0, 0];
          basis.forEach((row, index) =>
            row.forEach((v, j) => (prediction[j] += v * w[index])),
          );
          updates.push({
            sweep: iter + 1,
            coordinate: k,
            before,
            after: w[k],
            numerator,
            denominator,
            unconstrained,
            activations: [...w],
            prediction,
            errorSquared: target.reduce(
              (sum, v, j) => sum + (v - prediction[j]) ** 2,
              0,
            ),
          });
        }
      }
    const prediction = [0, 0];
    const powers = { ...zero };
    selected.forEach((s, k) => {
      powers[s.applianceId] = w[k] * s.power;
      basis[k].forEach((v, j) => (prediction[j] += v * w[k]));
    });
    const error = target.reduce(
      (sum, v, j) => sum + (v - prediction[j]) ** 2,
      0,
    );
    const deviation = w.reduce(
      (sum, v) => sum + ((v - 1) / 0.2) ** 2 * 0.08,
      0,
    );
    const temporalBonus = temporalPriorIds
      ? selected.reduce(
          (bonus, s) => bonus + (temporalPriorIds.has(s.applianceId) ? 0.65 : 0),
          0,
        )
      : 0;
    candidates.push({
      powers,
      error,
      score: error + selected.length * 0.9 + deviation - temporalBonus,
      residual: p - Object.values(powers).reduce((a, b) => a + b, 0),
      ids: selected.map((s) => s.applianceId),
      ...(onTrace ? { signatures: selected, basis, updates } : {}),
    });
  }
  function enumerate(i: number, selected: Signature[]) {
    if (i === groups.length) {
      fitCandidate(selected);
      return;
    }
    enumerate(i + 1, selected);
    for (const state of groups[i])
      if (state.power * (1 - state.tolerance) <= p + 3)
        enumerate(i + 1, [...selected, state]);
  }
  enumerate(0, []);
  candidates.sort((a, b) => a.score - b.score);
  const best = candidates[0];
  const plausible = candidates.filter(
    (c) => c.score <= best.score + 1.5 && c.error < 9,
  );
  const uncertain = KOS_APPLIANCES.filter((a) =>
    plausible.some((c) => c.ids.includes(a.id) !== best.ids.includes(a.id)),
  ).map((a) => a.id);
  if (!hasElectrical)
    best.ids.forEach((id) => {
      if (!uncertain.includes(id)) uncertain.push(id);
    });
  const unknown = best.error > 9 || best.ids.length === 0;
  const rawPowers = onTrace ? { ...best.powers } : undefined;
  const powers = unknown ? zero : best.powers;
  // Never scale fitted power upwards to force perfect energy agreement.
  const total = Object.values(powers).reduce((a, b) => a + b, 0);
  if (total > p) Object.keys(powers).forEach((id) => (powers[id] *= p / total));
  Object.keys(powers).forEach(
    (id) => (powers[id] = Math.floor(powers[id] * 100) / 100),
  );
  const fit: LoadFit = {
    powers,
    uncertain,
    residualWatt: Math.max(
      0,
      p - Object.values(powers).reduce((a, b) => a + b, 0),
    ),
    error: Math.sqrt(best.error),
    alternatives: plausible
      .slice(1, 4)
      .map(
        (c) =>
          c.ids
            .map((id) => KOS_APPLIANCES.find((a) => a.id === id)!.name)
            .join(" + ") || "Tanpa beban",
      ),
    quality: unknown ? "unknown" : uncertain.length ? "ambiguous" : "matched",
  };
  onTrace?.({
    power: p,
    apparent: s,
    nonActive: d,
    hasElectrical,
    scales: scale,
    target,
    signatures: best.signatures ?? [],
    basis: best.basis ?? [],
    updates: best.updates ?? [],
    rawPowers: rawPowers ?? { ...zero },
    candidates: candidates
      .slice(0, 5)
      .map((c) => ({
        name:
          c.signatures
            ?.map(
              (s) =>
                `${KOS_APPLIANCES.find((a) => a.id === s.applianceId)?.name} (${s.mode})`,
            )
            .join(" + ") || "Tanpa beban",
        score: c.score,
        errorSquared: c.error,
        count: c.ids.length,
      })),
    fit,
  });
  return fit;
}

export function traceLoad(
  measurement: Measurement,
  signatures = DEFAULT_SIGNATURES,
): SolverTrace {
  let trace: SolverTrace | undefined;
  solveLoad(measurement, signatures, (value) => {
    trace = value;
  });
  return trace!;
}
