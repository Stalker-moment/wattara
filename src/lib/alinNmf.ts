import { DisaggregationResult, RealtimeAnalysis } from "@/types/alin";
import { KOS_APPLIANCES, PLN_RATE_PER_KWH, KOS_DEVICE_ID } from "./apiConfig";
import { solveLoad, DEFAULT_SIGNATURES, type Signature } from "./loadSolver";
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
  usageKwh?: number;
  pf?: number;
  apparentPower?: number;
  reactivePower?: number;
}
export function runNmfDisaggregation(
  series: RawSeriesPoint[],
  granularity: DisaggregationResult["metadata"]["granularity"],
  timeframeLabel: string,
  stepDurationHours: number,
): DisaggregationResult {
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
  let measured = 0,
    error = 0,
    unknownKwh = 0;
  // Identical electrical readings have identical fits; energy accounting stays per minute.
  const fits = new Map<string, ReturnType<typeof solveLoad>>();
  const points = series.map((item) => {
    const p = Math.max(0, Number(item.avgPower) || 0);
    const apparent =
      item.apparentPower ??
      (item.avgVoltage && item.avgCurrent
        ? item.avgVoltage * item.avgCurrent
        : undefined);
    // Coarse averages cannot identify simultaneous devices. Keep energy unassigned.
    const coarse = !["minutely"].includes(granularity);
    const key = JSON.stringify([p, apparent ?? null, item.pf ?? null]);
    let fit = coarse ? undefined : fits.get(key);
    if (!coarse && !fit) {
      fit = solveLoad({ power: p, apparent, pf: item.pf });
      fits.set(key, fit);
    }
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
      actualCurrentAvailable: item.avgCurrent != null,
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
