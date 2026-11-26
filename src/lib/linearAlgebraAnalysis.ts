import { KOS_APPLIANCES } from "./apiConfig";
import {
  DEFAULT_SIGNATURES,
  traceLoad,
  type Measurement,
  type Signature,
  type SolverTrace,
} from "./loadSolver";

export interface BasisRowSummary {
  applianceId: string;
  name: string;
  shortName: string;
  mode: string;
  color: string;
  power: number;
  nonActive: number;
  apparent: number;
  pf: number;
  norm: number;
  angleDeg: number;
  tolerance: number;
}

export interface DictionaryMatrixAnalysis {
  rows: BasisRowSummary[];
  /** K × K Gram matrix G = H H^T where G[i][j] = h_i · h_j */
  gramMatrix: number[][];
  /** K × K Cosine similarity matrix C[i][j] = (h_i · h_j) / (||h_i|| ||h_j||) */
  cosineMatrix: number[][];
  /** K × K pairwise angles in degrees */
  angleMatrixDeg: number[][];
  /** 2 × 2 feature Gram matrix H^T H */
  featureGram: [[number, number], [number, number]];
  singularValues: [number, number];
  determinantHtH: number;
  conditionNumber: number;
  numericalRank: number;
  basisCount: number;
  featureCount: number;
  nullity: number;
  mostSimilarPair: {
    i: number;
    j: number;
    cosine: number;
    angleDeg: number;
  } | null;
  mostOrthogonalPair: {
    i: number;
    j: number;
    cosine: number;
    angleDeg: number;
  } | null;
}

export interface LeeSeungIteration {
  iter: number;
  frobeniusNorm: number;
  relativeErrorPct: number;
}

export interface SolverComparisonResult {
  input: {
    power: number;
    apparent: number;
    nonActive: number;
    pf: number;
  };
  boundedNnls: SolverTrace;
  leeSeung: {
    iterations: LeeSeungIteration[];
    weights: number[];
    powers: Record<string, number>;
    reconstructedPower: number;
    reconstructedNonActive: number;
    finalFrobenius: number;
    activeCount: number;
    basis: BasisRowSummary[];
  };
}

function shortApplianceName(id: string, fallback: string): string {
  switch (id) {
    case "kipas_angin":
      return "Kipas";
    case "charger_laptop":
      return "Laptop";
    case "charger_hp":
      return "HP";
    case "pompa_galon_standby":
      return "Pompa";
    case "setrika":
      return "Setrika";
    default:
      return fallback;
  }
}

export function nominalPerAppliance(
  signatures: Signature[] = DEFAULT_SIGNATURES,
): Signature[] {
  return KOS_APPLIANCES.map((app) => {
    const appSigs = signatures.filter((s) => s.applianceId === app.id);
    return (
      appSigs.find((s) => s.mode === "Nominal") ??
      appSigs[0] ?? {
        applianceId: app.id,
        mode: "Nominal",
        power: app.nominalWatt,
        nonActive: Math.sqrt(
          Math.max(0, app.nominalVA ** 2 - app.nominalWatt ** 2),
        ),
        tolerance: 0.16,
      }
    );
  });
}

/**
 * Computes exact Linear Algebra diagnostics for the dictionary matrix H ∈ R^(K×2)
 * with rows h_k = [P_k, D_k].
 */
export function analyzeDictionaryMatrix(
  signatures: Signature[] = nominalPerAppliance(),
): DictionaryMatrixAnalysis {
  const rows: BasisRowSummary[] = signatures.map((sig) => {
    const app = KOS_APPLIANCES.find((a) => a.id === sig.applianceId);
    const apparent = Math.hypot(sig.power, sig.nonActive);
    const pf = apparent > 0 ? sig.power / apparent : 1;
    const angleDeg =
      apparent > 0 ? (Math.atan2(sig.nonActive, sig.power) * 180) / Math.PI : 0;
    return {
      applianceId: sig.applianceId,
      name: app?.name ?? sig.applianceId,
      shortName: shortApplianceName(sig.applianceId, app?.name ?? sig.applianceId),
      mode: sig.mode,
      color: app?.color ?? "#84918e",
      power: sig.power,
      nonActive: sig.nonActive,
      apparent,
      pf,
      norm: apparent,
      angleDeg,
      tolerance: sig.tolerance,
    };
  });

  const K = rows.length;
  const gramMatrix: number[][] = Array.from({ length: K }, () =>
    new Array<number>(K).fill(0),
  );
  const cosineMatrix: number[][] = Array.from({ length: K }, () =>
    new Array<number>(K).fill(0),
  );
  const angleMatrixDeg: number[][] = Array.from({ length: K }, () =>
    new Array<number>(K).fill(0),
  );

  let mostSimilarPair: DictionaryMatrixAnalysis["mostSimilarPair"] = null;
  let mostOrthogonalPair: DictionaryMatrixAnalysis["mostOrthogonalPair"] = null;

  for (let i = 0; i < K; i++) {
    for (let j = 0; j < K; j++) {
      const dot =
        rows[i].power * rows[j].power + rows[i].nonActive * rows[j].nonActive;
      gramMatrix[i][j] = dot;
      const denom = rows[i].norm * rows[j].norm;
      const cos =
        i === j
          ? 1
          : denom > 0
            ? Math.max(-1, Math.min(1, dot / denom))
            : 0;
      const deg = (Math.acos(cos) * 180) / Math.PI;
      cosineMatrix[i][j] = cos;
      angleMatrixDeg[i][j] = deg;

      if (i < j && rows[i].applianceId !== rows[j].applianceId) {
        if (!mostSimilarPair || cos > mostSimilarPair.cosine) {
          mostSimilarPair = { i, j, cosine: cos, angleDeg: deg };
        }
        if (!mostOrthogonalPair || cos < mostOrthogonalPair.cosine) {
          mostOrthogonalPair = { i, j, cosine: cos, angleDeg: deg };
        }
      }
    }
  }

  // Exact 2x2 feature Gram matrix H^T H
  let a = 0;
  let b = 0;
  let c = 0;
  for (const r of rows) {
    a += r.power * r.power;
    b += r.power * r.nonActive;
    c += r.nonActive * r.nonActive;
  }
  const trace = a + c;
  const det = Math.max(0, a * c - b * b);
  const disc = Math.sqrt(Math.max(0, (a - c) ** 2 + 4 * b * b));
  const lambda1 = Math.max(0, (trace + disc) / 2);
  const lambda2 = Math.max(0, (trace - disc) / 2);
  const sigma1 = Math.sqrt(lambda1);
  const sigma2 = Math.sqrt(lambda2);
  const tol = Math.max(1e-9, sigma1 * 1e-9);
  const numericalRank = (sigma1 > tol ? 1 : 0) + (sigma2 > tol ? 1 : 0);
  const conditionNumber = sigma2 > tol ? sigma1 / sigma2 : Number.POSITIVE_INFINITY;

  return {
    rows,
    gramMatrix,
    cosineMatrix,
    angleMatrixDeg,
    featureGram: [
      [a, b],
      [b, c],
    ],
    singularValues: [sigma1, sigma2],
    determinantHtH: det,
    conditionNumber,
    numericalRank,
    basisCount: K,
    featureCount: 2,
    nullity: Math.max(0, K - numericalRank),
    mostSimilarPair,
    mostOrthogonalPair,
  };
}

/**
 * Compares Wattara's Fixed-Dictionary Sparse Bounded NNLS against classical
 * Lee & Seung (2001) multiplicative updates on the same observation v = [P, D].
 */
export function compareSolvers(
  measurement: Measurement,
  signatures: Signature[] = DEFAULT_SIGNATURES,
  maxIter = 50,
): SolverComparisonResult {
  const p = Number.isFinite(measurement.power)
    ? Math.max(0, measurement.power)
    : 0;
  const pfIn =
    Number.isFinite(measurement.pf) &&
    measurement.pf! > 0 &&
    measurement.pf! <= 1
      ? measurement.pf!
      : undefined;
  const s =
    Number.isFinite(measurement.apparent) && measurement.apparent! >= p * 0.98
      ? Math.max(p, measurement.apparent!)
      : pfIn
        ? p / pfIn
        : p;
  const d = Math.sqrt(Math.max(0, s * s - p * p));
  const pf = s > 0 ? p / s : 1;

  const boundedNnls = traceLoad(
    { power: p, apparent: s, pf },
    signatures,
  );

  // Classical Lee-Seung multiplicative update with fixed nominal H (5 × 2)
  const nominalSigs = nominalPerAppliance(signatures);
  const basisAnalysis = analyzeDictionaryMatrix(nominalSigs);
  const H = nominalSigs.map((sig) => [sig.power, sig.nonActive]);
  const K = H.length;
  const eps = 1e-9;

  // Normalized feature weights for numerical stability comparable to P & D magnitude
  const v = [p, d];
  const vNorm = Math.hypot(v[0], v[1]);
  const w = new Array<number>(K).fill(p > 0 ? 0.2 : 0);
  const iterations: LeeSeungIteration[] = [];

  const frob = () => {
    let predP = 0;
    let predD = 0;
    for (let k = 0; k < K; k++) {
      predP += w[k] * H[k][0];
      predD += w[k] * H[k][1];
    }
    const err = Math.hypot(v[0] - predP, v[1] - predD);
    return { err, predP, predD };
  };

  for (let iter = 0; iter <= maxIter; iter++) {
    const { err } = frob();
    iterations.push({
      iter,
      frobeniusNorm: err,
      relativeErrorPct: vNorm > 0 ? (err / vNorm) * 100 : 0,
    });
    if (iter === maxIter || p <= 0) break;

    // V H^T (1 × K)
    const vHt = new Array<number>(K);
    for (let k = 0; k < K; k++) {
      vHt[k] = v[0] * H[k][0] + v[1] * H[k][1];
    }
    // W H (1 × 2)
    let wh0 = 0;
    let wh1 = 0;
    for (let k = 0; k < K; k++) {
      wh0 += w[k] * H[k][0];
      wh1 += w[k] * H[k][1];
    }
    // (W H) H^T (1 × K)
    for (let k = 0; k < K; k++) {
      const denom = wh0 * H[k][0] + wh1 * H[k][1] + eps;
      w[k] = w[k] * (vHt[k] / denom);
    }
  }

  const { err: finalFrobenius, predP, predD } = frob();
  const powers: Record<string, number> = {};
  let activeCount = 0;
  nominalSigs.forEach((sig, k) => {
    const watt = Math.round(w[k] * sig.power * 100) / 100;
    powers[sig.applianceId] = watt;
    if (watt >= 1) activeCount++;
  });

  return {
    input: { power: p, apparent: s, nonActive: d, pf },
    boundedNnls,
    leeSeung: {
      iterations,
      weights: w,
      powers,
      reconstructedPower: predP,
      reconstructedNonActive: predD,
      finalFrobenius,
      activeCount,
      basis: basisAnalysis.rows,
    },
  };
}
