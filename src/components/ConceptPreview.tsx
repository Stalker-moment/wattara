"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, RotateCcw, Fan, Laptop, Smartphone } from "lucide-react";
const devices = [
  { name: "Kipas", power: 42, color: "var(--accent)", icon: Fan },
  { name: "Laptop", power: 52, color: "var(--success)", icon: Laptop },
  { name: "HP", power: 22, color: "var(--warning)", icon: Smartphone },
];
export default function ConceptPreview() {
  const [enabled, setEnabled] = useState([true, true, false]);
  const total = devices.reduce(
    (sum, d, i) => sum + (enabled[i] ? d.power : 0),
    0,
  );
  return (
    <section className="intro-demo" aria-label="Ilustrasi penjumlahan beban">
      <div className="intro-demo-plot">
        <div className="demo-caption">
          <span className="demo-tag">Satu pembacaan, beberapa beban</span>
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
            const height = enabled[i] ? d.power * 1.6 : 3;
            return (
              <g key={d.name}>
                <rect
                  x={85 + i * 79}
                  y={213 - height}
                  width="44"
                  height={height}
                  rx="5"
                  fill={d.color}
                  opacity={enabled[i] ? 1 : 0.2}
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
                  x={107 + i * 79}
                  y={202 - height}
                  textAnchor="middle"
                  fill="var(--text-primary)"
                  fontSize="12"
                >
                  {enabled[i] ? d.power : 0}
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
            return (
              enabled[i] && (
                <rect
                  key={d.name}
                  x="365"
                  y={213 - (before + d.power) * 1.6}
                  width="44"
                  height={d.power * 1.6}
                  fill={d.color}
                />
              )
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
            x="387"
            y={202 - total * 1.6}
            textAnchor="middle"
            fill="var(--text-primary)"
            fontSize="14"
            fontWeight="600"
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
        <p className="course-type">Coba konsepnya</p>
        <h2>
          Beban bergabung.
          <br />
          Pola tetap bisa dibaca.
        </h2>
        <p>
          Nyalakan contoh perangkat di bawah. Sensor membaca totalnya; model
          berusaha memperkirakan bagian tiap perangkat.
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
            Total ilustrasi
            <strong>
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
          Pahami model NMF <ArrowRight size={14} />
        </Link>
      </div>
    </section>
  );
}
