import benchmarksRaw from "./calibrationBenchmarksData.json";

export type CalibrationSampleTarget = 15 | 30 | 60;

export interface CalibrationPoint {
  t?: string;
  p: number;
  d: number;
}

export interface CalibrationBenchmark {
  id: string;
  title: string;
  category: "steady" | "moderate" | "cycling";
  dateLabel: string;
  description: string;
  applianceId: string;
  samples: CalibrationPoint[];
}

export type CalibrationVerdict = "verified" | "extend" | "rejected";

export interface CalibrationStatsSummary {
  sampleCount: number;
  medianPower: number;
  meanPower: number;
  medianNonActive: number;
  stdDevPower: number;
  cvPercent: number;
  maxSpreadPercent: number;
  /** 95% two-tailed Student-t margin of error in Watts */
  ci95HalfWidthWatt: number;
  /** 95% relative margin of error: t_{0.975, n-1} * CV / sqrt(n) (%) */
  rme95Percent: number;
  /** Minimum sample count needed to achieve ±2% RME_95% at observed CV */
  recommendedMinSamples: number;
  /** Recommended practical preset (15, 30, or 60) */
  recommendedPreset: CalibrationSampleTarget;
  /** Exact derived tolerance fed into Bounded NNLS */
  derivedTolerance: number;
  /** Whether Wattara's automatic spread <= 25% stability gate accepts this recording */
  passesStabilityGate: boolean;
  /** Honest scientific verdict for user & buyer transparency */
  verdict: CalibrationVerdict;
  verdictReason: string;
}

export interface ConvergencePoint {
  n: number;
  windowsTested: number;
  meanRme95Percent: number;
  medianEmpErrorPercent: number;
  p95EmpErrorPercent: number;
  meanSpreadPercent: number;
  gateRejectionRatePercent: number;
}

export interface SpikeImmunityResult {
  sampleCount: number;
  spikeFactor: number;
  cleanMedian: number;
  spikedMedian: number;
  medianShiftPercent: number;
  cleanMean: number;
  spikedMean: number;
  meanShiftPercent: number;
  spikedValue: number;
}

export interface BenchmarkEvaluation {
  benchmark: CalibrationBenchmark;
  referenceN: number;
  referenceMedian: number;
  referenceMean: number;
  referenceStdDev: number;
  referenceCvPercent: number;
  referenceSpreadPercent: number;
  at15: ConvergencePoint;
  at30: ConvergencePoint;
  convergence: ConvergencePoint[];
  spikeTest: SpikeImmunityResult;
}

export const CALIBRATION_STABILITY_GATE = 0.25; // 25% max deviation from median
export const CALIBRATION_TARGET_RME = 2.0; // ±2% target 95% relative margin of error

export const CALIBRATION_PRESETS: {
  n: CalibrationSampleTarget;
  durationLabel: string;
  label: string;
  hint: string;
}[] = [
  {
    n: 15,
    durationLabel: "30 dtk",
    label: "15 sampel · Cepat",
    hint: "Cukup untuk beban stabil (CV ≤ 5%: kipas, laptop, charger)",
  },
  {
    n: 30,
    durationLabel: "1 mnt",
    label: "30 sampel · Presisi",
    hint: "Ideal untuk beban beriak sedang (CV 5–10%)",
  },
  {
    n: 60,
    durationLabel: "2 mnt",
    label: "60 sampel · Tinggi",
    hint: "Interval kepercayaan ketat untuk beban fluktuatif / drift",
  },
];

// Two-tailed 95% Student-t critical values (alpha = 0.05 -> t_{0.975, df})
const T_CRIT_95_TABLE: readonly [number, number][] = [
  [1, 12.706],
  [2, 4.303],
  [3, 3.182],
  [4, 2.776],
  [5, 2.571],
  [6, 2.447],
  [7, 2.365],
  [8, 2.306],
  [9, 2.262],
  [10, 2.228],
  [11, 2.201],
  [12, 2.179],
  [13, 2.16],
  [14, 2.145],
  [15, 2.131],
  [16, 2.12],
  [17, 2.11],
  [18, 2.101],
  [19, 2.093],
  [20, 2.086],
  [21, 2.08],
  [22, 2.074],
  [23, 2.069],
  [24, 2.064],
  [25, 2.06],
  [26, 2.056],
  [27, 2.052],
  [28, 2.048],
  [29, 2.045],
  [30, 2.042],
  [35, 2.03],
  [40, 2.021],
  [45, 2.014],
  [50, 2.009],
  [60, 2.0],
  [80, 1.99],
  [100, 1.984],
  [120, 1.98],
];

export function studentTCritical95(df: number): number {
  if (!Number.isFinite(df) || df <= 1) return 12.706;
  const last = T_CRIT_95_TABLE[T_CRIT_95_TABLE.length - 1];
  if (df >= last[0]) return 1.96;
  for (let i = 0; i < T_CRIT_95_TABLE.length; i++) {
    const [k, v] = T_CRIT_95_TABLE[i];
    if (df === k) return v;
    if (i < T_CRIT_95_TABLE.length - 1) {
      const [kNext, vNext] = T_CRIT_95_TABLE[i + 1];
      if (df > k && df < kNext) {
        const frac = (df - k) / (kNext - k);
        return v + frac * (vNext - v);
      }
    }
  }
  return 1.96;
}

export function medianOf(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function meanOf(values: readonly number[]): number {
  if (values.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < values.length; i++) sum += values[i];
  return sum / values.length;
}

export function sampleStdDevOf(values: readonly number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const mean = meanOf(values);
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const diff = values[i] - mean;
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq / (n - 1));
}

export function percentileOf(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor(p * (sorted.length - 1))),
  );
  return sorted[idx];
}

/**
 * Computes iterative Student-t minimum sample size n_min such that
 * RME_95%(n) = t_{0.975, n-1} * CV / sqrt(n) <= targetRmePercent.
 */
export function minimumSamplesForTargetRme(
  cvPercent: number,
  targetRmePercent = CALIBRATION_TARGET_RME,
  floorN = 5,
): number {
  if (!Number.isFinite(cvPercent) || cvPercent <= 0) return floorN;
  if (!Number.isFinite(targetRmePercent) || targetRmePercent <= 0) return 60;
  let n = Math.max(
    floorN,
    Math.ceil(((1.96 * cvPercent) / targetRmePercent) ** 2),
  );
  // Iterate to account for exact finite-sample Student-t degrees of freedom
  for (let iter = 0; iter < 12; iter++) {
    const t = studentTCritical95(Math.max(1, n - 1));
    const needed = Math.max(
      floorN,
      Math.ceil(((t * cvPercent) / targetRmePercent) ** 2),
    );
    if (needed === n) break;
    n = needed;
    if (n > 500) return 500;
  }
  return n;
}

export function analyzeCalibrationSamples(
  samples: readonly CalibrationPoint[],
  targetRmePercent = CALIBRATION_TARGET_RME,
): CalibrationStatsSummary {
  const n = samples.length;
  if (n === 0) {
    return {
      sampleCount: 0,
      medianPower: 0,
      meanPower: 0,
      medianNonActive: 0,
      stdDevPower: 0,
      cvPercent: 0,
      maxSpreadPercent: 0,
      ci95HalfWidthWatt: 0,
      rme95Percent: 0,
      recommendedMinSamples: 15,
      recommendedPreset: 15,
      derivedTolerance: 0.06,
      passesStabilityGate: false,
      verdict: "extend",
      verdictReason: "Belum ada sampel terekam.",
    };
  }

  const powers = samples.map((s) => s.p);
  const nonActives = samples.map((s) => s.d);
  const medianPower = medianOf(powers);
  const meanPower = meanOf(powers);
  const medianNonActive = medianOf(nonActives);
  const stdDevPower = sampleStdDevOf(powers);
  const cvPercent = meanPower > 0 ? (stdDevPower / meanPower) * 100 : 0;

  let maxAbsDev = 0;
  for (let i = 0; i < powers.length; i++) {
    const dev = Math.abs(powers[i] - medianPower);
    if (dev > maxAbsDev) maxAbsDev = dev;
  }
  const maxSpreadRatio = medianPower > 0 ? maxAbsDev / medianPower : 1;
  const maxSpreadPercent = maxSpreadRatio * 100;

  const tCrit = n >= 2 ? studentTCritical95(n - 1) : 12.706;
  const ci95HalfWidthWatt = n >= 2 ? (tCrit * stdDevPower) / Math.sqrt(n) : 0;
  const rme95Percent =
    n >= 2 && meanPower > 0 ? (ci95HalfWidthWatt / meanPower) * 100 : 100;

  const recommendedMinSamples = minimumSamplesForTargetRme(
    cvPercent,
    targetRmePercent,
    5,
  );
  const recommendedPreset: CalibrationSampleTarget =
    recommendedMinSamples <= 15
      ? 15
      : recommendedMinSamples <= 30
        ? 30
        : 60;

  const derivedTolerance = Math.max(
    0.06,
    Math.min(CALIBRATION_STABILITY_GATE, maxSpreadRatio + 0.05),
  );
  const passesStabilityGate =
    medianPower >= 0.5 && maxSpreadRatio <= CALIBRATION_STABILITY_GATE;

  let verdict: CalibrationVerdict;
  let verdictReason: string;
  if (medianPower < 0.5) {
    verdict = "rejected";
    verdictReason =
      "Daya di bawah ambang 0,5 W. Pastikan perangkat target aktif.";
  } else if (!passesStabilityGate) {
    verdict = "rejected";
    verdictReason =
      "Spread melebihi batas 25%: beban fluktuatif/siklis ditolak otomatis. Rekam ulang saat stabil atau pisahkan mode.";
  } else if (n < 15) {
    verdict = "extend";
    verdictReason = `Menunggu minimal 15 sampel (saat ini ${n} sampel).`;
  } else if (rme95Percent <= targetRmePercent && cvPercent <= 5) {
    verdict = "verified";
    verdictReason =
      "Terverifikasi akurat: margin galat 95% di bawah ±2% dan jauh lebih ketat daripada toleransi solver.";
  } else if (rme95Percent <= 3.5) {
    verdict = "extend";
    verdictReason =
      "Dapat disimpan (lolos gerbang 25%), namun disarankan 30–60 sampel agar interval kepercayaan lebih ketat.";
  } else {
    verdict = "extend";
    verdictReason =
      "Variasi daya sedang: tambah durasi kalibrasi ke 30–60 sampel atau pecah ke mode operasi terpisah.";
  }

  return {
    sampleCount: n,
    medianPower,
    meanPower,
    medianNonActive,
    stdDevPower,
    cvPercent,
    maxSpreadPercent,
    ci95HalfWidthWatt,
    rme95Percent,
    recommendedMinSamples,
    recommendedPreset,
    derivedTolerance,
    passesStabilityGate,
    verdict,
    verdictReason,
  };
}

/**
 * Evaluates empirical rolling-window convergence across sample counts n
 * against the full long-duration recording median as ground-truth reference.
 */
export function computeConvergenceCurve(
  powers: readonly number[],
  sampleSizes: readonly number[] = [3, 5, 8, 10, 15, 20, 30, 45, 59],
): ConvergencePoint[] {
  const total = powers.length;
  if (total < 3) return [];
  const refMedian = medianOf(powers);
  if (refMedian <= 0) return [];

  const points: ConvergencePoint[] = [];
  for (const rawN of sampleSizes) {
    const n = Math.min(rawN, total);
    if (n < 3) continue;
    if (points.some((pt) => pt.n === n)) continue;

    const rmes: number[] = [];
    const empErrors: number[] = [];
    const spreads: number[] = [];
    let rejected = 0;

    const maxStart = total - n;
    for (let start = 0; start <= maxStart; start++) {
      const slice = powers.slice(start, start + n);
      const med = medianOf(slice);
      const mean = meanOf(slice);
      const sd = sampleStdDevOf(slice);
      const cv = mean > 0 ? (sd / mean) * 100 : 0;
      const rme = (studentTCritical95(n - 1) * cv) / Math.sqrt(n);
      const empErr = (Math.abs(med - refMedian) / refMedian) * 100;
      let maxDev = 0;
      for (let j = 0; j < slice.length; j++) {
        const d = Math.abs(slice[j] - med);
        if (d > maxDev) maxDev = d;
      }
      const sp = med > 0 ? (maxDev / med) * 100 : 100;

      rmes.push(rme);
      empErrors.push(empErr);
      spreads.push(sp);
      if (sp > CALIBRATION_STABILITY_GATE * 100) rejected++;
    }

    const windowsTested = rmes.length;
    points.push({
      n,
      windowsTested,
      meanRme95Percent: meanOf(rmes),
      medianEmpErrorPercent: medianOf(empErrors),
      p95EmpErrorPercent: percentileOf(empErrors, 0.95),
      meanSpreadPercent: meanOf(spreads),
      gateRejectionRatePercent:
        windowsTested > 0 ? (rejected / windowsTested) * 100 : 0,
    });
  }

  return points;
}

/**
 * Stress-tests Median vs Arithmetic Mean when 1 of n calibration samples is
 * corrupted by a turn-on inrush current/power spike (default +180%, factor 2.8x).
 */
export function evaluateSpikeImmunity(
  powers: readonly number[],
  windowSize = 15,
  spikeFactor = 2.8,
): SpikeImmunityResult {
  const n = Math.min(windowSize, powers.length);
  const base = powers.slice(0, n);
  if (base.length === 0) {
    return {
      sampleCount: 0,
      spikeFactor,
      cleanMedian: 0,
      spikedMedian: 0,
      medianShiftPercent: 0,
      cleanMean: 0,
      spikedMean: 0,
      meanShiftPercent: 0,
      spikedValue: 0,
    };
  }
  const spikedValue = base[0] * spikeFactor;
  const spiked = [spikedValue, ...base.slice(1)];
  const cleanMedian = medianOf(base);
  const spikedMedian = medianOf(spiked);
  const cleanMean = meanOf(base);
  const spikedMean = meanOf(spiked);

  return {
    sampleCount: n,
    spikeFactor,
    cleanMedian,
    spikedMedian,
    medianShiftPercent:
      cleanMedian > 0
        ? (Math.abs(spikedMedian - cleanMedian) / cleanMedian) * 100
        : 0,
    cleanMean,
    spikedMean,
    meanShiftPercent:
      cleanMean > 0
        ? (Math.abs(spikedMean - cleanMean) / cleanMean) * 100
        : 0,
    spikedValue,
  };
}

export const REAL_TRAINING_BENCHMARKS: CalibrationBenchmark[] =
  benchmarksRaw as CalibrationBenchmark[];

export function evaluateBenchmark(
  benchmark: CalibrationBenchmark,
  spikeFactor = 2.8,
): BenchmarkEvaluation {
  const powers = benchmark.samples.map((s) => s.p);
  const referenceMedian = medianOf(powers);
  const referenceMean = meanOf(powers);
  const referenceStdDev = sampleStdDevOf(powers);
  const referenceCvPercent =
    referenceMean > 0 ? (referenceStdDev / referenceMean) * 100 : 0;
  let maxDev = 0;
  for (let i = 0; i < powers.length; i++) {
    const d = Math.abs(powers[i] - referenceMedian);
    if (d > maxDev) maxDev = d;
  }
  const referenceSpreadPercent =
    referenceMedian > 0 ? (maxDev / referenceMedian) * 100 : 0;

  const convergence = computeConvergenceCurve(powers);
  const at15 =
    convergence.find((pt) => pt.n === 15) ??
    computeConvergenceCurve(powers, [15])[0];
  const at30 =
    convergence.find((pt) => pt.n === 30) ??
    computeConvergenceCurve(powers, [30])[0];

  return {
    benchmark,
    referenceN: powers.length,
    referenceMedian,
    referenceMean,
    referenceStdDev,
    referenceCvPercent,
    referenceSpreadPercent,
    at15,
    at30,
    convergence,
    spikeTest: evaluateSpikeImmunity(powers, 15, spikeFactor),
  };
}
