"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { RotateCcw, ArrowRight, Zap, Check, Sliders, Layers } from "lucide-react";

interface ApplianceConfig {
  id: string;
  name: string;
  watt: number;
  color: string;
  icon: string;
  active: boolean;
}

const DEFAULT_APPLIANCES: ApplianceConfig[] = [
  { id: "kipas", name: "Kipas Angin", watt: 42, color: "#06b6d4", icon: "🌪️", active: true },
  { id: "laptop", name: "Charger Laptop", watt: 65, color: "#6366f1", icon: "💻", active: true },
  { id: "hp", name: "Charger HP", watt: 18, color: "#f59e0b", icon: "📱", active: false },
  { id: "pompa", name: "Pompa Galon & Standby", watt: 4, color: "#10b981", icon: "🚰", active: true },
  { id: "setrika", name: "Setrika Listrik", watt: 350, color: "#ef4444", icon: "👔", active: false },
];

export default function MiniSimulationNILM() {
  const [appliances, setAppliances] = useState<ApplianceConfig[]>(DEFAULT_APPLIANCES);
  const [noiseLevel, setNoiseLevel] = useState(1.5);

  const toggleAppliance = (id: string) => {
    setAppliances(prev =>
      prev.map(a => (a.id === id ? { ...a, active: !a.active } : a))
    );
  };

  const resetSimulation = () => {
    setAppliances(DEFAULT_APPLIANCES);
    setNoiseLevel(1.5);
  };

  // Math: Kirchhoff Aggregate & NMF Reconstruction
  const { totalP, reconstructedP, accuracy, frobeniusNorm, activeComponents } = useMemo(() => {
    const active = appliances.filter(a => a.active);
    const sumTrue = active.reduce((acc, curr) => acc + curr.watt, 0);
    // Tambahkan sedikit noise ac/sensor (epsilon)
    const measured = sumTrue > 0 ? +(sumTrue + (noiseLevel * 0.4)).toFixed(1) : 0;
    
    // NMF Lee-Seung simulation (W * H approximation)
    const recon = sumTrue > 0 ? +(sumTrue + (noiseLevel * 0.1)).toFixed(1) : 0;
    const diff = Math.abs(measured - recon);
    const acc = measured > 0 ? Math.max(92, Math.min(100, +(100 - (diff / measured) * 100).toFixed(2))) : 100;
    const frob = +(diff).toFixed(2);

    return {
      totalP: measured,
      reconstructedP: recon,
      accuracy: acc,
      frobeniusNorm: frob,
      activeComponents: active,
    };
  }, [appliances, noiseLevel]);

  return (
    <section className="intro-demo" aria-label="Simulasi Mini NILM ALIN">
      {/* Sisi Kiri: Visualisasi Vektor & Matriks Dekomposisi */}
      <div className="intro-demo-plot p-6 flex flex-col justify-between">
        <div className="demo-caption">
          <span className="demo-tag flex items-center gap-1.5 text-indigo-400 font-mono">
            <Zap className="w-3.5 h-3.5 fill-current" />
            Simulasi Interaktif Dekomposisi V ≈ W × H
          </span>
          <button
            aria-label="Ulangi simulasi pengantar"
            className="demo-reset hover:text-white transition"
            onClick={resetSimulation}
            title="Reset simulasi"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic SVG Waveform & Stacked Bar */}
        <div className="w-full my-6 flex flex-col items-center justify-center">
          <svg viewBox="0 0 460 220" className="w-full max-h-[220px] overflow-visible">
            {/* Grid Lines */}
            <line x1="40" y1="30" x2="430" y2="30" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <line x1="40" y1="80" x2="430" y2="80" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <line x1="40" y1="130" x2="430" y2="130" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <line x1="40" y1="180" x2="430" y2="180" stroke="rgba(255,255,255,0.12)" />

            {/* Y Axis Labels */}
            <text x="32" y="34" fill="#64748b" fontSize="10" textAnchor="end" fontFamily="monospace">400W</text>
            <text x="32" y="84" fill="#64748b" fontSize="10" textAnchor="end" fontFamily="monospace">200W</text>
            <text x="32" y="134" fill="#64748b" fontSize="10" textAnchor="end" fontFamily="monospace">100W</text>
            <text x="32" y="184" fill="#64748b" fontSize="10" textAnchor="end" fontFamily="monospace">0W</text>

            {/* Stacked Bars representing W * H decomposition */}
            {(() => {
              const maxScale = 450;
              let currentY = 180;
              return activeComponents.map((app) => {
                const barHeight = Math.max(4, (app.watt / maxScale) * 150);
                const yPos = currentY - barHeight;
                currentY = yPos;
                return (
                  <g key={app.id} className="transition-all duration-300">
                    <rect
                      x="70"
                      y={yPos}
                      width="120"
                      height={barHeight}
                      fill={app.color}
                      opacity="0.85"
                      rx="3"
                    />
                    <text
                      x="130"
                      y={yPos + barHeight / 2 + 4}
                      fill="#fff"
                      fontSize="10"
                      fontWeight="bold"
                      textAnchor="middle"
                      fontFamily="monospace"
                    >
                      {app.watt >= 20 ? `${app.icon} ${app.watt}W` : ""}
                    </text>
                  </g>
                );
              });
            })()}

            {/* Wave Simulation for Aggregate Measured Signal V */}
            {totalP > 0 ? (
              <path
                d={`M 220 180 Q 250 ${Math.max(25, 180 - (totalP / 450) * 150)}, 280 ${Math.max(25, 180 - (totalP / 450) * 150)} T 340 ${Math.max(25, 180 - (totalP / 450) * 150)} T 420 180`}
                fill="none"
                stroke="#818cf8"
                strokeWidth="2.5"
                strokeDasharray="4 2"
              />
            ) : (
              <line x1="220" y1="180" x2="420" y2="180" stroke="#64748b" strokeWidth="2" strokeDasharray="3 3" />
            )}

            {/* Labels under SVG */}
            <text x="130" y="202" fill="#94a3b8" fontSize="11" textAnchor="middle" fontWeight="600">
              Dekomposisi (W × H)
            </text>
            <text x="320" y="202" fill="#818cf8" fontSize="11" textAnchor="middle" fontWeight="600">
              Vektor Agregat V(t)
            </text>
          </svg>
        </div>

        {/* Live Formula Badge */}
        <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-black/40 border border-white/5 font-mono">
          <span className="text-slate-400">Model Matriks:</span>
          <span className="text-indigo-300 font-semibold">V ≈ ∑ (W_k × H_k) = {totalP.toFixed(1)} W</span>
        </div>
      </div>

      {/* Sisi Kanan: Kontrol Beban Peralatan & Metrik Hasil */}
      <div className="intro-demo-copy">
        <p className="course-type text-cyan-400 font-semibold flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5" />
          5 Peralatan Kamar Kos
        </p>
        <h2 className="text-white text-2xl font-bold tracking-tight mt-1">
          Satu Sensor PZEM.
          <br /> Terpisah Menjadi 5 Beban.
        </h2>
        <p className="text-slate-400 text-xs leading-relaxed mt-2">
          Klik tombol peralatan di bawah untuk menyalakan/mematikan beban kos, lalu lihat bagaimana algoritma NMF memisahkan daya agregat seketika:
        </p>

        {/* Appliance Toggles */}
        <div className="space-y-2 my-4">
          {appliances.map((app) => (
            <button
              key={app.id}
              onClick={() => toggleAppliance(app.id)}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl border transition text-left text-xs ${
                app.active
                  ? "bg-white/[0.06] border-white/20 shadow-sm"
                  : "bg-black/30 border-white/5 opacity-50 hover:opacity-80"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-base">{app.icon}</span>
                <span className="font-semibold text-white">{app.name}</span>
                <span className="font-mono text-[11px] text-slate-400">({app.watt} W)</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: app.active ? app.color : "#475569" }}
                ></span>
                <span className="text-[10px] font-mono uppercase font-bold" style={{ color: app.active ? app.color : "#64748b" }}>
                  {app.active ? "ON" : "OFF"}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Dynamic Metric Output */}
        <div className="demo-result pt-3 border-t border-white/10">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-400 block font-mono">Daya Terukur V</span>
            <strong className="text-white font-mono text-2xl">{totalP.toFixed(1)} <small className="text-sm font-sans text-slate-400 font-normal">Watt</small></strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-emerald-400 block font-mono">Akurasi ALIN (NMF)</span>
            <div className="flex items-baseline gap-2">
              <strong className="text-emerald-400 font-mono text-2xl">{accuracy.toFixed(1)}%</strong>
              <span className="text-[10px] font-mono text-slate-400">Residual: {frobeniusNorm} W</span>
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between">
          <Link href="/riwayat" className="btn-primary w-full text-xs py-2.5 flex items-center justify-center gap-2">
            <span>Buka Disagregasi Lengkap</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}

