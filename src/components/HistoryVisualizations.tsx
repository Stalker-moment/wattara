"use client";
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Fan,
  Laptop,
  Smartphone,
  Plug,
  Flame,
  Info,
  BarChart3,
} from "lucide-react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
  type ChartData,
  type ChartOptions,
} from "chart.js";
import { Line, Doughnut, Bar } from "react-chartjs-2";
import { KOS_APPLIANCES, PLN_RATE_PER_KWH } from "@/lib/apiConfig";
import { historyChartPoints } from "@/lib/historyData";
import { useChartTheme } from "@/lib/theme";
import { useLanguage, tStatic } from "@/lib/i18n";
import type { DisaggregationResult } from "@/types/alin";
const rupiah = (energy: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(energy * PLN_RATE_PER_KWH);
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
);
const icons = [Fan, Laptop, Smartphone, Plug, Flame];
const format = (n: number, digits = 3) =>
  n.toLocaleString("id-ID", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
// This below-the-fold canvas is created only as it approaches the viewport.
const DeferredEnergyChart = memo(function DeferredEnergyChart({
  data,
  options,
}: {
  data: ChartData<"bar">;
  options: ChartOptions<"bar">;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!target.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px" },
    );
    observer.observe(target.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={target} className="history-energy-canvas">
      {visible ? (
        <Bar data={data} options={options} />
      ) : (
        <div className="history-chart-placeholder">
          <BarChart3 size={22} />
          <span>Grafik energi dimuat saat bagian ini dibuka.</span>
        </div>
      )}
    </div>
  );
});
export default memo(function HistoryVisualizations({
  data,
  rangeNavigation,
}: {
  data: DisaggregationResult;
  rangeNavigation?: ReactNode;
}) {
  const theme = useChartTheme();
  const { lang } = useLanguage();
  const minute = data.metadata.granularity === "minutely";
  const total = data.metadata.totalEnergyMeasuredKwh;
  const chartPoints = useMemo(
    () => historyChartPoints(data.points),
    [data.points],
  );
  const summarized = chartPoints.length < data.points.length;
  const appliances = useMemo(
    () =>
      KOS_APPLIANCES.map((app, index) => ({
        ...app,
        metric: data.applianceBreakdown.find((a) => a.id === app.id),
        Icon: icons[index],
      })),
    [data.applianceBreakdown],
  );
  const components = useMemo(
    () =>
      [
        ...KOS_APPLIANCES.map((a) => ({
          id: a.id,
          name: tStatic(
            a.name.replace("Charger Pompa Galon & Standby", "Pompa & standby"),
            lang,
          ),
          color: a.color,
        })),
        {
          id: "unidentified",
          name: tStatic("Belum teridentifikasi", lang),
          color: "#84918e",
        },
      ].map((app) => ({
        ...app,
        power: chartPoints.map((p) =>
          app.id === "unidentified"
            ? (p.powers.unidentified ??
              Math.max(
                0,
                p.actualPower -
                  KOS_APPLIANCES.reduce((s, a) => s + (p.powers[a.id] ?? 0), 0),
              ))
            : (p.powers[app.id] ?? 0),
        ),
      })),
    [chartPoints, lang],
  );
  const area = useMemo<ChartData<"line">>(
    () => ({
      labels: chartPoints.map((p) => p.label),
      datasets: minute
        ? [
            ...components.map((app) => ({
              label: app.name,
              data: app.power,
              borderColor: app.color,
              backgroundColor: app.color + "a6",
              borderWidth: 1,
              pointRadius: 0,
              pointHitRadius: 8,
              fill: true,
              tension: 0,
              stack: "loads",
            })),
            {
              label: tStatic("Total terukur", lang),
              data: chartPoints.map((p) => p.actualPower),
              borderColor: theme.primary,
              backgroundColor: "transparent",
              borderWidth: 1.4,
              borderDash: [4, 4],
              pointRadius: 0,
              fill: false,
              stack: "meter",
              order: -1,
            },
          ]
        : [
            {
              label: tStatic("Energi terukur", lang),
              data: chartPoints.map((p) => p.usageKwh),
              borderColor: theme.accent,
              backgroundColor: theme.fill,
              borderWidth: 2,
              pointRadius: chartPoints.length <= 12 ? 3 : 0,
              pointHitRadius: 10,
              fill: true,
              tension: 0.15,
            },
          ],
    }),
    [chartPoints, minute, components, lang, theme.primary, theme.accent, theme.fill],
  );
  const shares = useMemo(() => {
    if (minute)
      return data.applianceBreakdown
        .filter((a) => a.totalKwh > 0)
        .map((a) => ({
          name: tStatic(a.name, lang),
          color: a.color,
          value: a.totalKwh,
        }));
    const rows = data.points
      .filter((p) => p.usageKwh > 0)
      .map((p) => ({ name: p.label, value: p.usageKwh }))
      .sort((a, b) => b.value - a.value);
    const colors = [theme.accent, "#06b6d4", "#10b981", "#f59e0b", "#ef7990"];
    const top = rows.slice(0, 5).map((r, i) => ({ ...r, color: colors[i] }));
    const remaining = rows.slice(5).reduce((s, r) => s + r.value, 0);
    return remaining > 0
      ? [
          ...top,
          {
            name: tStatic("Interval lainnya", lang),
            value: remaining,
            color: "#84918e",
          },
        ]
      : top;
  }, [data.applianceBreakdown, data.points, minute, lang, theme.accent]);
  const doughnut = useMemo<ChartData<"doughnut">>(
    () => ({
      labels: shares.length
        ? shares.map((s) => s.name)
        : [tStatic("Belum ada energi", lang)],
      datasets: [
        {
          data: shares.length ? shares.map((s) => s.value) : [1],
          backgroundColor: shares.length
            ? shares.map((s) => s.color)
            : [theme.grid],
          borderColor: theme.surface,
          borderWidth: 3,
          hoverOffset: 3,
        },
      ],
    }),
    [shares, lang, theme.grid, theme.surface],
  );
  const energy = useMemo<ChartData<"bar">>(
    () => ({
      labels: chartPoints.map((p) => p.label),
      datasets: minute
        ? components.map((app) => ({
            label: app.name,
            data: chartPoints.map(
              (p, i) =>
                p.deviceEnergy?.[app.id] ??
                (p.actualPower > 0
                  ? (p.usageKwh * app.power[i]) / p.actualPower
                  : app.id === "unidentified"
                    ? p.usageKwh
                    : 0),
            ),
            backgroundColor: app.color,
            borderRadius: 2,
            maxBarThickness: 24,
            stack: "energy",
          }))
        : [
            {
              label: tStatic("Energi terukur", lang),
              data: chartPoints.map((p) => p.usageKwh),
              backgroundColor: theme.accent,
              borderRadius: 4,
              maxBarThickness: 42,
            },
          ],
    }),
    [chartPoints, minute, components, lang, theme.accent],
  );
  const tooltip = useMemo(
    () => ({
      backgroundColor: theme.surface,
      titleColor: theme.primary,
      bodyColor: theme.primary,
      borderColor: theme.grid,
      borderWidth: 1,
      padding: 12,
    }),
    [theme.surface, theme.primary, theme.grid],
  );
  const areaOptions = useMemo<ChartOptions<"line">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltip,
          callbacks: {
            label: (context) =>
              ` ${context.dataset.label}: ${format(Number(context.parsed.y), minute ? 1 : 4)} ${minute ? "W" : "kWh"}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: theme.text, maxTicksLimit: 10, maxRotation: 0 },
        },
        y: {
          stacked: minute,
          beginAtZero: true,
          grid: { color: theme.grid },
          ticks: { color: theme.text },
          title: {
            display: true,
            text: minute ? "Watt" : "kWh",
            color: theme.text,
          },
        },
      },
    }),
    [minute, tooltip, theme.text, theme.grid],
  );
  const energyOptions = useMemo<ChartOptions<"bar">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltip,
          callbacks: {
            label: (context) =>
              ` ${context.dataset.label}: ${format(Number(context.parsed.y), 5)} kWh`,
          },
        },
      },
      scales: {
        x: {
          stacked: minute,
          grid: { display: false },
          ticks: { color: theme.text, maxTicksLimit: 12, maxRotation: 0 },
        },
        y: {
          stacked: minute,
          beginAtZero: true,
          grid: { color: theme.grid },
          ticks: { color: theme.text },
          title: { display: true, text: "kWh", color: theme.text },
        },
      },
    }),
    [minute, tooltip, theme.text, theme.grid],
  );
  const donutOptions = useMemo<ChartOptions<"doughnut">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      cutout: "76%",
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltip,
          enabled: shares.length > 0,
          callbacks: {
            label: (context) =>
              ` ${format(context.parsed, 4)} kWh · ${format(total ? (context.parsed / total) * 100 : 0, 1)}% · ${rupiah(context.parsed)}`,
          },
        },
      },
    }),
    [tooltip, shares.length, total],
  );
  const [shareMode, setShareMode] = useState<"percent" | "cost">("percent");
  const residual =
    data.metadata.unidentifiedKwh ??
    data.applianceBreakdown.find((a) => a.id === "unidentified")?.totalKwh ??
    0;
  return (
    <div className="history-visualizations">
      <section
        className="history-device-section"
        aria-labelledby="device-breakdown-title"
      >
        <div className="history-device-heading">
          <div>
            <span className="overline">
              {minute ? "HASIL MODEL NONNEGATIF" : "PERANGKAT KAMAR KOS"}
            </span>
            <h2 id="device-breakdown-title">Estimasi kontribusi perangkat</h2>
          </div>
          <div
            className="history-share-controls"
            role="group"
            aria-label="Tampilan kontribusi"
          >
            <button
              type="button"
              aria-pressed={shareMode === "percent"}
              onClick={() => setShareMode("percent")}
            >
              Persentase
            </button>
            <button
              type="button"
              aria-pressed={shareMode === "cost"}
              onClick={() => setShareMode("cost")}
            >
              Biaya (Rp)
            </button>
          </div>
        </div>
        <div className="history-device-grid">
          {appliances.map((app) => {
            const { Icon, metric } = app;
            const share = metric?.percentage ?? 0;
            return (
              <article
                className="history-device-card"
                style={{ "--device-color": app.color } as CSSProperties}
                key={app.id}
              >
                <div className="history-device-top">
                  <span>
                    {minute
                      ? shareMode === "cost"
                        ? rupiah(metric?.totalKwh ?? 0)
                        : `${format(share, 1)}%`
                      : "Perlu data menit"}
                  </span>
                  <Icon size={19} />
                </div>
                <h3>
                  {app.name.replace(
                    "Charger Pompa Galon & Standby",
                    "Pompa galon & standby",
                  )}
                </h3>
                <p>{app.category}</p>
                <div className="history-device-meter">
                  <i
                    style={{
                      width: minute
                        ? `${Math.min(100, Math.max(0, share))}%`
                        : "0%",
                    }}
                  />
                </div>
                <dl>
                  <div>
                    <dt>Estimasi biaya</dt>
                    <dd>{minute ? rupiah(metric?.totalKwh ?? 0) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Energi</dt>
                    <dd>
                      {minute ? format(metric?.totalKwh ?? 0, 4) : "—"}
                      <small> kWh</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Daya puncak</dt>
                    <dd>
                      {minute ? format(metric?.peakWatt ?? 0, 1) : "—"}
                      <small> W</small>
                    </dd>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
        {!minute && (
          <p className="history-device-note">
            <Info size={13} />
            Total energi periode ini tetap ditampilkan di grafik. Estimasi
            perangkat memerlukan data menit.
          </p>
        )}
      </section>
      <div className="history-analysis-grid">
        <section className="panel history-area-panel">
          <div className="panel-heading">
            <div>
              <span className="overline">
                {minute ? "DEKOMPOSISI BEBAN" : "POLA PEMAKAIAN"}
              </span>
              <h2>
                {minute
                  ? "Profil kontribusi daya tiap perangkat"
                  : "Profil energi sepanjang periode"}
              </h2>
            </div>
            <span className="muted">
              {minute ? "Area bertumpuk · W" : "Energi terukur · kWh"}
            </span>
          </div>
          {rangeNavigation}
          <div className="history-area-canvas">
            {!minute && data.points.length === 1 ? (
              <Bar data={energy} options={energyOptions} />
            ) : (
              <Line data={area} options={areaOptions} />
            )}
          </div>
          {summarized && (
            <p className="history-chart-resolution">
              {`Seluruh ${data.points.length.toLocaleString("id-ID")} menit tetap dihitung. Grafik diringkas menjadi ${chartPoints.length} kelompok (rata-rata daya); pilih satu jam untuk melihat tiap menit.`}
            </p>
          )}
          <div className="history-chart-legend" data-no-translate="true">
            {minute ? (
              components.map((app) => (
                <span key={app.id}>
                  <i style={{ background: app.color }} />
                  {app.name}
                </span>
              ))
            ) : (
              <span>
                <i style={{ background: theme.accent }} />
                {tStatic("Energi terukur", lang)}
              </span>
            )}
          </div>
          <p className="panel-note">
            {minute
              ? `Garis putus-putus menunjukkan daya meter. Energi belum teridentifikasi: ${format(residual, 4)} kWh.`
              : "Grafik memakai energi meter pada setiap interval. Tidak ada identitas perangkat yang ditebak dari rata-rata periode besar."}
          </p>
        </section>
        <section className="panel history-donut-panel">
          <div className="panel-heading">
            <div>
              <span className="overline">PORSI PEMAKAIAN</span>
              <h2>Proporsi konsumsi energi</h2>
            </div>
          </div>
          <p className="history-donut-caption">
            {minute
              ? "Kontribusi perangkat pada rentang ini"
              : "Lima interval terbesar dan interval lainnya"}
          </p>
          <div className="history-donut-canvas">
            <Doughnut data={doughnut} options={donutOptions} />
            <div className="history-donut-center">
              <strong>
                {shareMode === "cost" ? rupiah(total) : format(total)}
              </strong>
              <span>
                {shareMode === "cost"
                  ? "estimasi biaya rentang"
                  : "kWh terukur"}
              </span>
            </div>
          </div>
          <p className="history-donut-caption">
            Biaya = energi × {rupiah(1)}/kWh. Estimasi mengikuti tarif aplikasi,
            termasuk residual.
          </p>
          <div className="history-share-legend">
            {shares.map((share) => (
              <div key={share.name}>
                <span data-no-translate={minute ? "true" : undefined}>
                  <i style={{ background: share.color }} />
                  {share.name}
                </span>
                <strong>
                  {shareMode === "cost"
                    ? rupiah(share.value)
                    : `${format(total ? (share.value / total) * 100 : 0, 1)}%`}
                </strong>
              </div>
            ))}
            {shares.length === 0 && <p>Belum ada konsumsi tercatat.</p>}
          </div>
        </section>
      </div>
      <section className="panel history-energy-panel">
        <div className="panel-heading">
          <div>
            <span className="overline">DISTRIBUSI ENERGI</span>
            <h2>Energi tiap langkah waktu</h2>
          </div>
          <span className="muted">
            {minute ? "Kontribusi bertumpuk · kWh" : "Energi terukur · kWh"}
          </span>
        </div>
        <DeferredEnergyChart data={energy} options={energyOptions} />
        <p className="chart-foot">
          <span>
            {minute
              ? "Energi setiap menit dibagi menurut hasil model; residual tetap disertakan."
              : "Gunakan tabel rincian untuk menelusuri interval hingga tingkat menit."}
          </span>
          <span>{data.points.length} interval</span>
        </p>
      </section>
    </div>
  );
});
