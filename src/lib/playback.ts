import type { DisaggregationResult, DisaggregatedPoint } from "../types/alin";
import { traceLoad, DEFAULT_SIGNATURES, type Signature, type SolverTrace } from "./loadSolver";
import { KOS_APPLIANCES } from "./apiConfig";
export interface PlaybackFrame {
  phase:
    | "read"
    | "features"
    | "basis"
    | "initial"
    | "update"
    | "compare"
    | "reconstruct"
    | "energy"
    | "total";
  title: string;
  detail: string;
  formula: string;
  line: number;
  powers: Record<string, number>;
  activeId?: string;
  updateIndex?: number;
  pointIndex?: number;
  cumulativeKwh?: number;
}
const n = (value: number, digits = 3) =>
  Number(value.toFixed(digits)).toString();
export function createPlayback(
  data: DisaggregationResult,
  index: number,
  customSignatures: Signature[] = DEFAULT_SIGNATURES,
): { frames: PlaybackFrame[]; trace?: SolverTrace } {
  const point = data.points[index];
  if (!point) return { frames: [] };
  const zero = Object.fromEntries(KOS_APPLIANCES.map((a) => [a.id, 0]));
  const total = data.metadata.totalEnergyMeasuredKwh;
  if (data.metadata.granularity !== "minutely") {
    const frames: PlaybackFrame[] = [
      {
        phase: "read",
        title: "Baca energi meter",
        detail: `Interval ${point.label} berasal dari rentang yang sedang ditampilkan. Ringkasan ini tidak menjalankan pemisahan perangkat.`,
        formula: `E_i=${n(point.usageKwh, 6)}\\;\\mathrm{kWh}`,
        line: 0,
        powers: zero,
        pointIndex: index,
      },
      {
        phase: "energy",
        title: "Hubungkan energi dan daya rata-rata",
        detail:
          "Energi memakai nilai meter. Daya pada interval besar dapat merupakan nilai turunan; rumus ini tidak mengidentifikasi perangkat.",
        formula: `\\overline P_i=\\frac{1000E_i}{\\Delta t_i}=${n((point.usageKwh * 1000) / (point.durationHours || 1))}\\;\\mathrm W`,
        line: 1,
        powers: zero,
        pointIndex: index,
      },
    ];
    let cumulative = 0;
    data.points.forEach((p, i) => {
      const before = cumulative;
      cumulative += p.usageKwh;
      frames.push({
        phase: "total",
        title: `Jumlahkan interval ${i + 1} dari ${data.points.length}`,
        detail: `Tambahkan ${p.label}: ${n(before, 6)} + ${n(p.usageKwh, 6)} = ${n(cumulative, 6)} kWh.`,
        formula: `E_{1:${i + 1}}=${n(before, 6)}+${n(p.usageKwh, 6)}=${n(cumulative, 6)}\\;\\mathrm{kWh}`,
        line: 2,
        powers: zero,
        pointIndex: i,
        cumulativeKwh: cumulative,
      });
    });
    frames.push({
      phase: "total",
      title: "Ringkasan seluruh rentang",
      detail:
        "Jumlah energi dan estimasi biaya ini adalah hasil yang sedang ditampilkan di riwayat, bukan data contoh.",
      formula: `E_{\\mathrm{total}}=\\sum_{i=1}^{${data.points.length}}E_i=${n(total, 6)}\\;\\mathrm{kWh}`,
      line: 3,
      powers: zero,
      cumulativeKwh: total,
    });
    return { frames };
  }
  const observed =
    point.apparentPower > point.actualPower || point.actualCurrent > 0;
  const input = point.solverInput ?? {
    power: point.actualPower,
    apparent: observed ? point.apparentPower : undefined,
    pf: observed ? point.pf : undefined,
  };
  const trace = traceLoad(input, customSignatures);
  const { signatures, updates } = trace;
  const initial = { ...zero };
  signatures.forEach((s) => (initial[s.applianceId] = s.power));
  const frames: PlaybackFrame[] = [
    {
      phase: "read",
      title: "Baca satu baris sensor",
      detail: `Data ${point.label}: P = ${n(point.actualPower)} W, S = ${n(trace.apparent)} VA. ${trace.hasElectrical ? "Karakteristik listrik tersedia." : "Fitur listrik tambahan tidak tersedia; identitas lebih ambigu."}`,
      formula: `P_i=${n(point.actualPower)}\\;\\mathrm W,\\quad S_i=${n(trace.apparent)}\\;\\mathrm{VA}`,
      line: 0,
      powers: zero,
    },
    {
      phase: "features",
      title: "Bentuk vektor fitur",
      detail:
        "D adalah daya nonaktif, bukan Q reaktif murni untuk charger nonlinear. S berasal dari V×I atau fallback PF yang tersedia di solver.",
      formula: `D_i=\\sqrt{\\max(0,${n(trace.apparent)}^2-${n(point.actualPower)}^2)}=${n(trace.nonActive)}\\;\\mathrm{VA}`,
      line: 1,
      powers: zero,
    },
    {
      phase: "basis",
      title: "Kunci kamus H",
      detail: `Pemutaran mengikuti kandidat terbaik dari solver yang sama. ${signatures.length} mode terpilih; setiap perangkat hanya boleh memakai satu mode. H tidak diubah selama optimasi.`,
      formula: `V\\approx WH,\\quad H_k=[P_k,D_k],\\quad W\\geq0`,
      line: 2,
      powers: initial,
    },
    {
      phase: "initial",
      title: "Normalisasi dan inisialisasi aktivasi",
      detail: `Skala P = ${n(trace.scales[0])}, skala D = ${n(trace.scales[1])}. Koefisien tiap mode pada kandidat ini dimulai dari 1.`,
      formula: `v=[${n(trace.target[0])},${n(trace.target[1])}],\\quad w_k^{(0)}=1`,
      line: 3,
      powers: initial,
    },
  ];
  updates.forEach((update, updateIndex) => {
    const signature = signatures[update.coordinate];
    const app = KOS_APPLIANCES.find((a) => a.id === signature.applianceId)!;
    const powers = { ...zero };
    signatures.forEach(
      (s, k) => (powers[s.applianceId] = s.power * update.activations[k]),
    );
    frames.push({
      phase: "update",
      title: `Sapuan ${update.sweep}/45 · ${app.name}`,
      detail: `Koefisien ${n(update.before, 5)} → ${n(update.after, 5)}. Batas mode ${n(1 - signature.tolerance)} sampai ${n(1 + signature.tolerance)}. Residual kuadrat ternormalisasi: ${n(update.errorSquared, 6)}.`,
      formula: `w_k\\leftarrow\\operatorname{clip}_{[${n(1 - signature.tolerance)},${n(1 + signature.tolerance)}]}\\!\\left(\\frac{${n(update.numerator, 5)}}{${n(update.denominator, 5)}}\\right)=${n(update.after, 5)}`,
      line: 4,
      powers,
      activeId: signature.applianceId,
      updateIndex,
    });
  });
  const last = frames.at(-1)!.powers;
  frames.push({
    phase: "compare",
    title: "Bandingkan kandidat",
    detail:
      "Solver menilai residual, jumlah perangkat, dan penyimpangan dari daya nominal. Skor terkecil menang; alternatif dekat tetap ditandai ambigu.",
    formula: `J=\\|v-wH\\|_2^2+0.9K+0.08\\sum_k\\left(\\frac{w_k-1}{0.2}\\right)^2`,
    line: 5,
    powers: last,
  });
  const raw = Object.values(trace.rawPowers).reduce((s, p) => s + p, 0);
  frames.push({
    phase: "reconstruct",
    title: "Rekonstruksi dan simpan residual",
    detail: `Model sebelum rekonsiliasi: ${n(raw)} W. Keluaran solver: ${trace.fit.quality}. Daya tidak dipaksa naik untuk mencapai total sensor; beban yang tidak cocok tetap residual.`,
    formula: `P_i=\\sum_k\\widehat P_{ik}+R_i,\\quad R_i=${n(point.powers.unidentified ?? trace.fit.residualWatt)}\\;\\mathrm W`,
    line: 6,
    powers: point.powers,
  });
  frames.push({
    phase: "energy",
    title: "Bagi energi pada menit ini",
    detail: `Energi meter pada ${point.label} = ${n(point.usageKwh, 6)} kWh. Alokasi tiap perangkat mengikuti proporsi daya, dengan residual dihitung terpisah.`,
    formula:
      point.actualPower > 0
        ? `E_{ik}=E_i\\frac{\\widehat P_{ik}}{P_i},\\quad E_i=${n(point.usageKwh, 6)}\\;\\mathrm{kWh}`
        : `P_i=0\\;\\Rightarrow\\;E_{\\mathrm{residu}}=E_i=${n(point.usageKwh, 6)}\\;\\mathrm{kWh}`,
    line: 7,
    powers: point.powers,
  });
  frames.push({
    phase: "total",
    title: "Akumulasi seluruh rentang",
    detail: `Seluruh ${data.points.length.toLocaleString("id-ID")} baris dijumlahkan untuk kartu dan donut riwayat. Jejak iterasi di atas adalah kandidat terbaik untuk titik ${point.label}, bukan iterasi buatan.`,
    formula: `E_k=\\sum_{i=1}^{${data.points.length}}E_{ik},\\quad E_{\\mathrm{total}}=${n(total, 6)}\\;\\mathrm{kWh}`,
    line: 8,
    powers: point.powers,
    cumulativeKwh: total,
  });
  return {
    frames:
      trace.fit.quality === "idle"
        ? frames.filter(
            (f) => !["basis", "initial", "compare"].includes(f.phase),
          )
        : frames,
    trace,
  };
}
export function sampleEnergy(point: DisaggregatedPoint, id: string) {
  return point.actualPower > 0
    ? (point.usageKwh * (point.powers[id] ?? 0)) / point.actualPower
    : id === "unidentified"
      ? point.usageKwh
      : 0;
}

export interface EnergyPrefixSums {
  cumTotal: number[];
  cumByAppliance: Record<string, number[]>;
  cumCost: number[];
  totalEnergy: number;
  totalCost: number;
}

export function computeEnergyPrefixSums(
  data: DisaggregationResult,
): EnergyPrefixSums {
  const points = data?.points ?? [];
  const N = points.length;
  const applianceIds = [
    ...KOS_APPLIANCES.map((a) => a.id),
    "unidentified",
  ];
  if (data?.applianceBreakdown) {
    for (const a of data.applianceBreakdown) {
      if (!applianceIds.includes(a.id)) applianceIds.push(a.id);
    }
  }

  const cumTotal = new Array<number>(N);
  const cumCost = new Array<number>(N);
  const cumByAppliance: Record<string, number[]> = {};
  const appRunning: Record<string, number> = {};

  for (const id of applianceIds) {
    cumByAppliance[id] = new Array<number>(N);
    appRunning[id] = 0;
  }

  const totalMeasured = data?.metadata?.totalEnergyMeasuredKwh ?? 0;
  const totalCostVal = data?.metadata?.estimatedCostIdr ?? 0;

  let totalRunning = 0;
  for (let i = 0; i < N; i++) {
    const p = points[i];
    totalRunning += p.usageKwh;
    cumTotal[i] = totalRunning;

    for (const id of applianceIds) {
      const e = sampleEnergy(p, id);
      appRunning[id] += e;
      cumByAppliance[id][i] = appRunning[id];
    }

    cumCost[i] =
      totalMeasured > 0
        ? Math.round((totalRunning / totalMeasured) * totalCostVal)
        : 0;
  }

  return {
    cumTotal,
    cumByAppliance,
    cumCost,
    totalEnergy: totalMeasured,
    totalCost: totalCostVal,
  };
}
