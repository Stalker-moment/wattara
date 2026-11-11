"use client";

import React, { useEffect, useState } from "react";
import katex from "katex";
import { BookOpen, Sparkles, CheckCircle2 } from "lucide-react";

function MathDisplay({ math, display = true }: { math: string; display?: boolean }) {
  const [html, setHtml] = useState("");

  useEffect(() => {
    try {
      const rendered = katex.renderToString(math, {
        displayMode: display,
        throwOnError: false
      });
      setHtml(rendered);
    } catch {
      setHtml(math);
    }
  }, [math, display]);

  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function AcademicFormulas() {
  return (
    <div className="space-y-8">
      
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-3 border-l-4 border-l-indigo-500">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-[var(--accent)] text-xs font-semibold">
          <BookOpen className="w-3.5 h-3.5" />
          <span>METODOLOGI & ALJABAR LINIER (ALIN)</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
          Formulasi Matematis Non-Negative Matrix Factorization (NMF)
        </h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-4xl leading-relaxed">
          Disagregasi beban listrik tanpa intervensi fisik (NILM) diselesaikan melalui faktorisasi matriks agregat multi-fitur sensor PZEM menjadi matriks aktivasi temporal dan matriks tanda tangan peralatan tanpa melanggar batasan fisik non-negatif.
        </p>
      </div>

      {/* Persamaan 1: Dekomposisi Matriks */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/20 text-[var(--accent)] font-bold text-xs">1</span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Dekomposisi Matriks Observasi</h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Diberikan matriks konsumsi agregat sensor PZEM-004T <MathDisplay math="V \in \mathbb{R}_{+}^{N \times M}" display={false} /> di mana <MathDisplay math="N" display={false} /> adalah jumlah sampel waktu (menit, jam, hari, dll) dan <MathDisplay math="M = 3" display={false} /> fitur kelistrikan: Daya Nyata (<MathDisplay math="P" display={false} />), Daya Semu (<MathDisplay math="S = V \cdot I" display={false} />), dan Daya Reaktif (<MathDisplay math="Q = \sqrt{S^2 - P^2}" display={false} />). Matriks <MathDisplay math="V" display={false} /> difaktorkan menjadi hasil kali dua matriks berdimensi rendah:
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="V \approx W \times H" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[var(--border-subtle)] space-y-1">
            <span className="font-bold text-[var(--accent)] font-mono">V (N × 3)</span>
            <p className="text-[var(--text-secondary)]">Matriks data agregat terukur: Daya Nyata <MathDisplay math="P" display={false} />, Daya Semu <MathDisplay math="S" display={false} />, dan Daya Reaktif <MathDisplay math="Q" display={false} />.</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[var(--border-subtle)] space-y-1">
            <span className="font-bold text-[var(--info)] font-mono">W (N × 5)</span>
            <p className="text-[var(--text-secondary)]">Matriks koefisien aktivasi temporal per waktu untuk masing-masing 5 peralatan kamar kos.</p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[var(--border-subtle)] space-y-1">
            <span className="font-bold text-[var(--success)] font-mono">H (5 × 3)</span>
            <p className="text-[var(--text-secondary)]">Matriks tanda tangan beban basis (Power Signature): <MathDisplay math="[P_{\text{basis}}, S_{\text{basis}}, Q_{\text{basis}}]" display={false} />.</p>
          </div>
        </div>
      </div>

      {/* Persamaan 2: Fungsi Kerugian & Aturan Multiplikatif */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-500/20 text-[var(--info)] font-bold text-xs">2</span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Fungsi Objektif & Aturan Pembaruan Multiplikatif</h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Optimasi diselesaikan dengan meminimalkan norma Frobenius antara matriks observasi <MathDisplay math="V" display={false} /> dan aproksimasi rekonstruksi <MathDisplay math="WH" display={false} />:
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="\min_{W \ge 0, \, H \ge 0} \mathcal{L}(W, H) = \frac{1}{2} \|V - WH\|_F^2 = \frac{1}{2} \sum_{i=1}^{N} \sum_{j=1}^{M} \left( V_{ij} - \sum_{k=1}^{K} W_{ik} H_{kj} \right)^2" />
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-2">
          Menggunakan algoritma pembaruan multiplikatif Lee & Seung (2001), elemen <MathDisplay math="W" display={false} /> dan <MathDisplay math="H" display={false} /> diperbarui secara bergantian sampai konvergen dengan penambahan konstanta regularisasi <MathDisplay math="\epsilon = 10^{-9}" display={false} /> untuk stabilitas numerik:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="katex-box">
            <div className="text-[11px] font-mono text-[var(--info)] font-semibold mb-2">Pembaruan Matriks Aktivasi W:</div>
            <MathDisplay math="W_{ik} \leftarrow W_{ik} \frac{(V H^T)_{ik}}{(W H H^T)_{ik} + \epsilon}" />
          </div>
          <div className="katex-box">
            <div className="text-[11px] font-mono text-[var(--success)] font-semibold mb-2">Pembaruan Matriks Tanda Tangan H:</div>
            <MathDisplay math="H_{kj} \leftarrow H_{kj} \frac{(W^T V)_{kj}}{(W^T W H)_{kj} + \epsilon}" />
          </div>
        </div>
      </div>

      {/* Persamaan 3: Konservasi Daya & Fisika Alat */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/20 text-[var(--warning)] font-bold text-xs">3</span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">Konservasi Energi & Karakteristik Fisik 5 Alat Kos</h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Untuk menjamin hukum kekekalan daya Kirchhoff, total daya hasil rekonstruksi dinormalisasi agar identik dengan daya total terukur sensor PZEM pada setiap titik waktu <MathDisplay math="i" display={false} />:
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="P_{i, k} = (W_{ik} \cdot H_{k, 0}) \times \frac{P_i^{\text{measured}}}{\sum_{m=1}^{K} (W_{im} \cdot H_{m, 0})}, \quad \sum_{k=1}^{K} P_{i, k} = P_i^{\text{measured}}" />
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-2">
          Energi listrik harian per peralatan dalam kilowatt-jam (<MathDisplay math="E_k" display={false} />) dihitung melalui integrasi numerik Riemann:
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="E_k = \frac{1}{1000} \sum_{i=1}^{N} P_{i, k} \times \Delta t \quad [\text{kWh}]" />
        </div>

        {/* Tabel Tanda Tangan Fisik 5 Alat */}
        <div className="overflow-x-auto pt-3">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] uppercase bg-white/5 text-[var(--text-secondary)] border-b border-[var(--border-subtle)] font-mono">
              <tr>
                <th className="py-2.5 px-3">Peralatan Kos</th>
                <th className="py-2.5 px-3">Tipe Beban Fisik</th>
                <th className="py-2.5 px-3">Daya Nyata P (W)</th>
                <th className="py-2.5 px-3">Daya Semu S (VA)</th>
                <th className="py-2.5 px-3">Daya Reaktif Q (VAR)</th>
                <th className="py-2.5 px-3">Power Factor (cos φ)</th>
                <th className="py-2.5 px-3">Status Observasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[var(--text-secondary)]">
              <tr>
                <td className="py-2.5 px-3 font-semibold text-[var(--info)]">🌪️ Kipas Angin</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Induktif AC</td>
                <td className="py-2.5 px-3">45.8 W</td>
                <td className="py-2.5 px-3">47.5 VA</td>
                <td className="py-2.5 px-3">12.5 VAR</td>
                <td className="py-2.5 px-3 text-[var(--info)]">0.96</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Aktif dominan (Sangat Sering)</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-[var(--accent)]">💻 Charger Laptop</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Kapasitif / SMPS</td>
                <td className="py-2.5 px-3">49.0 W</td>
                <td className="py-2.5 px-3">53.2 VA</td>
                <td className="py-2.5 px-3">20.8 VAR</td>
                <td className="py-2.5 px-3 text-[var(--accent)]">0.92</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Aktif jam produktif</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-[var(--warning)]">📱 Charger HP</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">SMPS Fast Charge</td>
                <td className="py-2.5 px-3">23.4 W</td>
                <td className="py-2.5 px-3">25.5 VA</td>
                <td className="py-2.5 px-3">10.1 VAR</td>
                <td className="py-2.5 px-3 text-[var(--warning)]">0.91</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Pulsa pengisian intermiten</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-semibold text-[var(--success)]">🚰 Pompa Galon & Standby</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Beban Parasitik</td>
                <td className="py-2.5 px-3">4.1 W</td>
                <td className="py-2.5 px-3">10.8 VA</td>
                <td className="py-2.5 px-3">10.0 VAR</td>
                <td className="py-2.5 px-3 text-[var(--success)]">0.37</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Kontinu 24 jam</td>
              </tr>
              <tr className="bg-rose-500/5">
                <td className="py-2.5 px-3 font-semibold text-[var(--danger)]">👔 Setrika Listrik</td>
                <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">Resistif Murni</td>
                <td className="py-2.5 px-3">350.0 W</td>
                <td className="py-2.5 px-3">350.0 VA</td>
                <td className="py-2.5 px-3">0.0 VAR</td>
                <td className="py-2.5 px-3 text-[var(--danger)]">1.00</td>
                <td className="py-2.5 px-3 font-sans text-[var(--danger)] font-semibold">TIDAK AKTIF / STANDBY</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/20 text-xs text-indigo-200 leading-relaxed">
          <strong>Validasi Sains Nilai Setrika Listrik:</strong> Setrika listrik menggunakan kawat pemanas nikelin murni (<MathDisplay math="\cos \phi = 1.0" display={false} />) dengan daya &ge; 300 W. Jika daya puncak terukur sensor kamar kos tidak pernah mencapai 300 W, algoritma NMF secara otomatis mempertahankan <MathDisplay math="W_{\text{setrika}} \approx 0" display={false} />, mencerminkan fakta bahwa setrika tidak dioperasikan pada hari tersebut.
        </div>
      </div>

    </div>
  );
}
