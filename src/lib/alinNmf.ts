import { DisaggregationResult, RealtimeAnalysis } from "@/types/alin";
import { KOS_APPLIANCES, PLN_RATE_PER_KWH, KOS_DEVICE_ID } from "./apiConfig";
import {
  solveLoad,
  DEFAULT_SIGNATURES,
  type LoadFit,
  type Signature,
} from "./loadSolver";

export interface RawSeriesPoint {
  label: string;
  periodKey?: string;
  durationHours?: number;
  sampleCount?: number;
  maxPower?: number;
  timestamp?: string | null;
  avgPower: number;
  avgVoltage?: number;
  avgCurrent?: number;
  actualCurrentAvailable?: boolean;
  usageKwh?: number;
  pf?: number;
  apparentPower?: number;
  reactivePower?: number;
}

export interface DisaggregationOptions {
  signatures?: Signature[];
  temporalSmoothing?: boolean;
}

function activeIdsOf(fit: LoadFit): Set<string> {
  const ids = new Set<string>();
  if (fit.quality === "unknown" || fit.quality === "idle") return ids;
  for (const [id, watt] of Object.entries(fit.powers)) {
    if (watt >= 2) ids.add(id);
  }
  return ids;
}

export function runNmfDisaggregation(
  series: RawSeriesPoint[],
  granularity: DisaggregationResult["metadata"]["granularity"],
  timeframeLabel: string,
  stepDurationHours: number,
  options?: DisaggregationOptions,
): DisaggregationResult {
  const signatures = options?.signatures?.length
    ? options.signatures
    : DEFAULT_SIGNATURES;
  const temporalSmoothing = Boolean(options?.temporalSmoothing);
  const coarse = !["minutely"].includes(granularity);

  const totals = KOS_APPLIANCES.map((a) => ({
    id: a.id,
    name: a.name,
    category: a.category,
    usagePattern: a.usagePattern,
    color: a.color,
    icon: a.icon,
    signatureP: a.nominalWatt,
    signatureS: a.nominalVA,
    signatureQ: a.nominalVAR,
    totalKwh: 0,
    percentage: 0,
    peakWatt: 0,
    activeCount: 0,
  }));

  // Pass 1: single-frame bounded NNLS with memoization for identical electrical inputs.
  const fitsCache = new Map<string, LoadFit>();
  const inputs = series.map((item) => {
    const p = Math.max(0, Number(item.avgPower) || 0);
    const apparent =
      item.apparentPower ??
      (item.avgVoltage && item.avgCurrent
        ? item.avgVoltage * item.avgCurrent
        : undefined);
    return { p, apparent, pf: item.pf };
  });

  const frameFits: (LoadFit | undefined)[] = inputs.map((inp) => {
    if (coarse) return undefined;
    const key = JSON.stringify([inp.p, inp.apparent ?? null, inp.pf ?? null]);
    let fit = fitsCache.get(key);
    if (!fit) {
      fit = solveLoad(
        { power: inp.p, apparent: inp.apparent, pf: inp.pf },
        signatures,
      );
      fitsCache.set(key, fit);
    }
    return fit;
  });

  // Pass 2 (optional): Two-neighbor temporal continuity regularization to reduce 1-minute chattering.
  const finalFits = [...frameFits];
  if (!coarse && temporalSmoothing && series.length >= 3) {
    const frameActive = frameFits.map((f) => (f ? activeIdsOf(f) : new Set<string>()));
    for (let i = 1; i < series.length - 1; i++) {
      const inp = inputs[i];
      if (inp.p < 5) continue;
      const prev = frameActive[i - 1];
      const next = frameActive[i + 1];
      const cur = frameActive[i];
      const sharedPrior = new Set<string>();
      for (const id of prev) {
        if (next.has(id)) sharedPrior.add(id);
      }
      if (!sharedPrior.size) continue;
      let differs = false;
      for (const id of sharedPrior) {
        if (!cur.has(id)) {
          differs = true;
          break;
        }
      }
      if (!differs) {
        for (const id of cur) {
          if (!sharedPrior.has(id)) {
            differs = true;
            break;
          }
        }
      }
      if (differs) {
        finalFits[i] = solveLoad(
          { power: inp.p, apparent: inp.apparent, pf: inp.pf },
          signatures,
          undefined,
          sharedPrior,
        );
      }
    }
  }

  let measured = 0,
    error = 0,
    unknownKwh = 0;

  const points = series.map((item, idx) => {
    const { p, apparent } = inputs[idx];
    const fit = finalFits[idx];
    const powers = coarse
      ? Object.fromEntries(KOS_APPLIANCES.map((a) => [a.id, 0]))
      : fit!.powers;
    const energy =
      item.usageKwh ?? (p / 1000) * (item.durationHours ?? stepDurationHours);
    measured += energy;
    totals.forEach((a) => {
      const watt = powers[a.id];
      a.totalKwh += p > 0 ? (energy * watt) / p : 0;
      a.peakWatt = Math.max(a.peakWatt, watt);
      if (watt >= 2) a.activeCount++;
    });
    const assigned = Object.values(powers).reduce((a, b) => a + b, 0);
    unknownKwh += p > 0 ? energy * Math.max(0, 1 - assigned / p) : energy;
    error += (p - assigned) ** 2;
    const s = Math.max(p, apparent ?? p / (item.pf || 1));
    return {
      label: item.label,
      solverInput: coarse ? undefined : { power: p, apparent, pf: item.pf },
      periodKey: item.periodKey,
      durationHours: item.durationHours ?? stepDurationHours,
      sampleCount: item.sampleCount,
      maxPower: item.maxPower,
      timestamp: item.timestamp || null,
      actualPower: p,
      actualVoltage: item.avgVoltage || 0,
      actualCurrent: item.avgCurrent ?? 0,
      actualCurrentAvailable:
        item.actualCurrentAvailable ?? item.avgCurrent != null,
      apparentPower: s,
      reactivePower: Math.sqrt(Math.max(0, s * s - p * p)),
      pf: s ? p / s : 0,
      usageKwh: energy,
      powers: { ...powers, unidentified: Math.max(0, p - assigned) },
    };
  });

  const assigned = totals.reduce((s, a) => s + a.totalKwh, 0);
  totals.forEach((a) => {
    a.percentage = measured ? (a.totalKwh / measured) * 100 : 0;
  });

  return {
    metadata: {
      deviceId: KOS_DEVICE_ID,
      granularity,
      timeframeLabel,
      totalPoints: series.length,
      totalEnergyKwh: assigned,
      totalEnergyMeasuredKwh: measured,
      estimatedCostIdr: Math.round(measured * PLN_RATE_PER_KWH),
      reconstructionAccuracyPct: measured ? (assigned / measured) * 100 : 0,
      rmse: series.length ? Math.sqrt(error / series.length) : 0,
      generatedAt: new Date().toISOString(),
      unidentifiedKwh: unknownKwh,
      analysisMode:
        granularity === "minutely" ? "minute-estimates" : "energy-summary",
    },
    applianceBreakdown: [
      ...totals,
      {
        id: "unidentified",
        name: "Belum teridentifikasi",
        category: "Residual",
        usagePattern: "Perlu data rinci / kalibrasi",
        color: "#708079",
        icon: "?",
        signatureP: 0,
        signatureS: 0,
        signatureQ: 0,
        totalKwh: unknownKwh,
        percentage: measured ? (unknownKwh / measured) * 100 : 0,
        peakWatt: Math.max(0, ...points.map((p) => p.powers.unidentified)),
        activeCount: 0,
      },
    ],
    points,
  };
}

/**
 * Re-runs disaggregation purely client-side on an already-fetched DisaggregationResult
 * (e.g. applying browser-calibrated profiles or temporal smoothing without extra API calls).
 */
export function reanalyzeDisaggregationResult(
  source: DisaggregationResult,
  options: DisaggregationOptions,
): DisaggregationResult {
  if (source.metadata.granularity !== "minutely") return source;
  const series: RawSeriesPoint[] = source.points.map((p) => ({
    label: p.label,
    periodKey: p.periodKey,
    durationHours: p.durationHours ?? 1 / 60,
    sampleCount: p.sampleCount,
    maxPower: p.maxPower,
    timestamp: p.timestamp,
    avgPower: p.solverInput?.power ?? p.actualPower,
    avgVoltage: p.actualVoltage,
    avgCurrent: p.actualCurrentAvailable === false ? undefined : p.actualCurrent,
    actualCurrentAvailable: p.actualCurrentAvailable,
    apparentPower: p.solverInput?.apparent,
    pf: p.solverInput?.pf,
    usageKwh: p.usageKwh,
  }));
  const recomputed = runNmfDisaggregation(
    series,
    source.metadata.granularity,
    source.metadata.timeframeLabel,
    1 / 60,
    options,
  );
  return {
    ...recomputed,
    metadata: {
      ...recomputed.metadata,
      generatedAt: source.metadata.generatedAt,
    },
  };
}

export function analyzeRealtimeLoad(
  log: Record<string, unknown> | null,
  signatures: Signature[] = DEFAULT_SIGNATURES,
): RealtimeAnalysis {
  const num = (key: string, fallback = 0) => {
    const value = Number(log?.[key]);
    return Number.isFinite(value) ? value : fallback;
  };
  const p = Math.max(0, num("power")),
    v = num("voltage"),
    a = num("current");
  const s = v > 0 && a >= 0 ? Math.max(p, v * a) : p / (num("pf", 1) || 1);
  const timestamp = typeof log?.createdAt === "string" ? log.createdAt : "";
  const age = Date.now() - Date.parse(timestamp);
  const status =
    log && Number.isFinite(age) && age >= -30000 && age < 30000
      ? "ONLINE"
      : "OFFLINE";
  const fit = solveLoad(
    { power: p, apparent: v > 0 && a > 0 ? s : undefined, pf: num("pf") },
    signatures,
  );
  return {
    status,
    timestamp,
    telemetry: {
      powerWatt: p,
      voltageVolt: v,
      currentAmpere: a,
      powerFactor: num("pf"),
      frequencyHz: num("frequency"),
      apparentPowerVA: s,
      reactivePowerVAR: Math.sqrt(Math.max(0, s * s - p * p)),
      energyKwh: log?.energy == null ? undefined : num("energy"),
    },
    inference: {
      ...fit,
      method: "Fixed-dictionary sparse NMF / bounded NNLS",
      calibrated: signatures.some((s) => s.calibrated),
    },
    estimatedAppliances: KOS_APPLIANCES.map((app) => ({
      ...app,
      estimatedWatt: fit.powers[app.id],
      isActive:
        status === "ONLINE" &&
        fit.quality !== "unknown" &&
        !fit.uncertain.includes(app.id) &&
        fit.powers[app.id] >= 1,
      confidence: 0,
      state:
        status !== "ONLINE"
          ? "stale"
          : fit.quality === "unknown"
            ? "unknown"
            : fit.uncertain.includes(app.id)
              ? "uncertain"
              : fit.powers[app.id] >= 1
                ? "estimated"
                : "off",
    })),
  };
}
