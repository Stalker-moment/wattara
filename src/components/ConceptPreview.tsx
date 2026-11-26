"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Fan, Laptop, Smartphone } from "lucide-react";

const devices = [
  { name: "Kipas", power: 42, color: "#06b6d4", icon: Fan },
  { name: "Laptop", power: 52, color: "#6366f1", icon: Laptop },
  { name: "HP", power: 22, color: "#f59e0b", icon: Smartphone },
];

export default function ConceptPreview() {
  const [enabled, setEnabled] = useState([true, true, false]);
  const total = devices.reduce(
    (sum, d, i) => sum + (enabled[i] ? d.power : 0),
    0,
  );
  const activeCount = enabled.filter(Boolean).length;

  return (
    <section
      className="intro-demo ed-concept"
      aria-label="Ilustrasi penjumlahan beban"
    >
      <div className="intro-demo-plot">
        <div className="demo-caption">
          <span className="demo-tag">
            Simulasi interaktif · penjumlahan linier
          </span>
          <button
            className="demo-reset"
            aria-label="Reset ilustrasi"
            onClick={() => setEnabled([true, true, false])}
          >
            <RotateCcw size={15} />
          </button>
        </div>
        <svg
          viewBox="0 0 470 260"
          role="img"
          aria-label={`Ilustrasi daya gabungan ${total} watt`}
        >
          <path d="M45 40V213H430" stroke="var(--border-default)" fill="none" />
          {[50, 100, 150].map((y) => (
            <path
              key={y}
              d={`M45 ${y}H430`}
              stroke="var(--border-subtle)"
              strokeDasharray="3 5"
            />
          ))}
          {devices.map((d, i) => {
            const height = enabled[i] ? d.power * 1.6 : 4;
            const y = 213 - height;
            return (
              <g key={d.name}>
                <rect
                  className="ed-anim-bar"
                  x={85 + i * 79}
                  y={y}
                  width="44"
                  height={height}
                  rx="8"
                  fill={d.color}
                  opacity={enabled[i] ? 0.92 : 0.16}
                />
                <text
                  x={107 + i * 79}
                  y="236"
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize="11"
                >
                  {d.name}
                </text>
                <text
                  className="ed-anim-label mono"
                  x={107 + i * 79}
                  y={y - 10}
                  textAnchor="middle"
                  fill={enabled[i] ? "var(--text-primary)" : "var(--text-muted)"}
                  fontSize="12"
                >
                  {enabled[i] ? `${d.power}` : "0"}
                </text>
              </g>
            );
          })}
          <path
            d="M327 90v92m-5-5 5 5 5-5"
            stroke="var(--text-muted)"
            fill="none"
          />
          {devices.map((d, i) => {
            const before = devices
              .slice(0, i)
              .reduce((sum, b, j) => sum + (enabled[j] ? b.power : 0), 0);
            const h = enabled[i] ? d.power * 1.6 : 0;
            const y = 213 - (before + (enabled[i] ? d.power : 0)) * 1.6;
            return (
              <rect
                key={d.name}
                className="ed-anim-bar"
                x="365"
                y={y}
                width="44"
                height={h}
                rx="4"
                fill={d.color}
                opacity={enabled[i] ? 0.95 : 0}
              />
            );
          })}
          <text
            x="387"
            y="236"
            textAnchor="middle"
            fill="var(--text-secondary)"
            fontSize="11"
          >
            Total
          </text>
          <text
            className="ed-anim-label mono"
            x="387"
            y={Math.max(26, 200 - total * 1.6)}
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="14"
            fontWeight="650"
          >
            {total} W
          </text>
        </svg>
        <div className="demo-legend">
          {devices.map((d) => (
            <span key={d.name}>
              <i style={{ background: d.color }} />
              {d.name}
            </span>
          ))}
        </div>
        <p className="demo-disclaimer">
          Ilustrasi konseptual · nilai nominal, bukan data sensor
        </p>
      </div>
      <div className="intro-demo-copy">
        <p className="course-type">Coba konsepnya secara langsung</p>
        <h2>
          Beban bergabung.
          <br />
          Pola tetap bisa dibaca.
        </h2>
        <p>
          Nyalakan atau matikan contoh perangkat di bawah. Sensor hanya membaca
          jumlah akhirnya; model aljabar linier mengurai kembali porsi setiap
          perangkat.
        </p>
        <div className="demo-switches">
          {devices.map((d, i) => {
            const Icon = d.icon;
            return (
              <button
                key={d.name}
                aria-pressed={enabled[i]}
                onClick={() =>
                  setEnabled((v) => v.map((on, j) => (j === i ? !on : on)))
                }
              >
                <Icon size={16} />
                {d.name}
                <i />
              </button>
            );
          })}
        </div>
        <div className="demo-result">
          <span>
            Total ilustrasi ({activeCount} aktif)
            <strong className="mono">
              {total}
              <small> W</small>
            </strong>
          </span>
          <p>
            V ≈ W × H<br />
            <span>Agregat ≈ aktivasi × tanda tangan</span>
          </p>
        </div>
        <Link className="text-link" href="/teori">
          Eksplorasi ruang vektor di Lab Aljabar Linier <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
