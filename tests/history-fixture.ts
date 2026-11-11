const at = "2026-11-09T16:00:00Z";
export function result(
  g: string,
  date = "2026-11-09",
  year = "2026",
  month = "11",
  hour = "all",
) {
  const rows =
    g === "yearly"
      ? [{ label: "2026", periodKey: "2026", usageKwh: 63.668 }]
      : g === "monthly"
        ? [
            { label: "Feb", periodKey: `${year}-02`, usageKwh: 4.2 },
            { label: "Nov", periodKey: `${year}-11`, usageKwh: 7.677 },
          ]
        : g === "daily"
          ? [
              {
                label: "01 Nov",
                periodKey: `${year}-${month.padStart(2, "0")}-01`,
                usageKwh: 1.114,
              },
              {
                label: "08 Nov",
                periodKey: `${year}-${month.padStart(2, "0")}-08`,
                usageKwh: 0.998,
              },
            ]
          : g === "minutely"
            ? Array.from({ length: hour === "all" ? 1440 : 60 }, (_, i) => ({
                label: `${hour === "all" ? String(Math.floor(i / 60)).padStart(2, "0") : hour.padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`,
                periodKey: `${date}T${hour === "all" ? String(Math.floor(i / 60)).padStart(2, "0") : hour.padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`,
                usageKwh: 0.0007,
              }))
            : Array.from({ length: 24 }, (_, i) => ({
                label: `${String(i).padStart(2, "0")}:00`,
                periodKey: `${date}T${String(i).padStart(2, "0")}:00`,
                usageKwh: 0.042,
              }));
  const points = rows.map((r) => ({
    ...r,
    actualPower: 42,
    actualVoltage: 220,
    actualCurrent: 0.2,
    pf: 0.95,
    apparentPower: 44,
    reactivePower: 13,
    powers: { kipas_angin: 42, unidentified: 0 },
  }));
  return {
    metadata: {
      deviceId: "test",
      granularity: g,
      timeframeLabel:
        g === "monthly"
          ? `Tahun ${year}`
          : g === "daily"
            ? `${month} / ${year}`
            : g === "yearly"
              ? "Riwayat tahunan"
              : date,
      totalPoints: points.length,
      totalEnergyKwh: g === "minutely" ? 0.042 : 0,
      totalEnergyMeasuredKwh: points.reduce((a, p) => a + p.usageKwh, 0),
      estimatedCostIdr: 1456,
      reconstructionAccuracyPct: g === "minutely" ? 100 : 0,
      rmse: 0,
      generatedAt: at,
    },
    points,
    applianceBreakdown: [
      {
        id: "kipas_angin",
        name: "Kipas Angin",
        color: "#06b6d4",
        totalKwh: 0.042,
        percentage: 100,
      },
      {
        id: "unidentified",
        name: "Belum teridentifikasi",
        color: "#708079",
        totalKwh: 0,
        percentage: 0,
      },
    ],
  };
}
