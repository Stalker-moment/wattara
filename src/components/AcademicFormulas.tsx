"use client";

import { useMemo } from "react";
import katex from "katex";
import { BookOpen } from "lucide-react";
import { KOS_APPLIANCES } from "@/lib/apiConfig";
import { DEFAULT_SIGNATURES } from "@/lib/loadSolver";
import { analyzeDictionaryMatrix } from "@/lib/linearAlgebraAnalysis";

function MathDisplay({
  math,
  display = true,
}: {
  math: string;
  display?: boolean;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: display,
        throwOnError: false,
      });
    } catch {
      return math;
    }
  }, [math, display]);

  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function AcademicFormulas() {
  const dictionary = useMemo(
    () => analyzeDictionaryMatrix(DEFAULT_SIGNATURES),
    [],
  );

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-3 border-l-4 border-l-indigo-500">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-[var(--accent)] text-xs font-semibold">
          <BookOpen className="w-3.5 h-3.5" />
          <span>METODOLOGI &amp; ALJABAR LINIER (ALIN)</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
          Formulasi Matematis NMF Tersupervisi &amp; Bounded NNLS
        </h2>
        <p className="text-sm text-[var(--text-secondary)] max-w-4xl leading-relaxed">
          Disagregasi beban listrik non-intrusif (NILM) memodelkan pembacaan
          agregat satu sensor PZEM-004T sebagai kombinasi linier nonnegatif dari
          vektor tanda tangan perangkat pada ruang fitur dua dimensi{" "}
          <MathDisplay math="(P, D) \in \mathbb{R}_+^2" display={false} />.
        </p>
      </div>

      {/* Persamaan 1: Ruang Fitur Independen & Matriks Observasi */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-500/20 text-[var(--accent)] font-bold text-xs">
            1
          </span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Ruang Fitur Independen &amp; Faktorisasi Matriks V ≈ W × H
          </h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Sensor PZEM-004T mengukur daya aktif{" "}
          <MathDisplay math="P" display={false} /> (Watt) dan daya semu{" "}
          <MathDisplay math="S = V_{\text{rms}} \cdot I_{\text{rms}}" display={false} />{" "}
          (VA). Karena <MathDisplay math="S" display={false} /> bergantung secara
          kuadratik pada daya aktif dan nonaktif (
          <MathDisplay math="S^2 = P^2 + D^2" display={false} />), vektor fitur
          independen yang dicocokkan solver memiliki dimensi{" "}
          <MathDisplay math="M = 2" display={false} />:
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="v_i = \begin{bmatrix} P_i & D_i \end{bmatrix} \in \mathbb{R}_+^{1 \times 2}, \qquad D_i = \sqrt{\max\!\left(0,\, S_i^2 - P_i^2\right)}" />
        </div>

        <div className="katex-box text-center">
          <MathDisplay math="V \approx W H, \qquad V \in \mathbb{R}_+^{N \times 2}, \; W \in \mathbb{R}_+^{N \times K}, \; H \in \mathbb{R}_+^{K \times 2}" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 text-xs">
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[var(--border-subtle)] space-y-1">
            <span className="font-bold text-[var(--accent)] font-mono">
              V (N × 2)
            </span>
            <p className="text-[var(--text-secondary)]">
              Matriks observasi sensor per menit: daya aktif{" "}
              <MathDisplay math="P" display={false} /> dan daya nonaktif{" "}
              <MathDisplay math="D" display={false} /> (mencakup daya reaktif{" "}
              <MathDisplay math="Q" display={false} /> dan distorsi harmonisa SMPS).
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[var(--border-subtle)] space-y-1">
            <span className="font-bold text-[var(--info)] font-mono">
              W (N × K)
            </span>
            <p className="text-[var(--text-secondary)]">
              Matriks koefisien aktivasi temporal. Untuk setiap perangkat aktif,
              koefisien dibatasi di sekitar 1:{" "}
              <MathDisplay math="w_k \in [1-\tau_k,\, 1+\tau_k]" display={false} />.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white/[0.02] border border-[var(--border-subtle)] space-y-1">
            <span className="font-bold text-[var(--success)] font-mono">
              H ({dictionary.basisCount} × 2) — Dikunci
            </span>
            <p className="text-[var(--text-secondary)]">
              Kamus tanda tangan tetap{" "}
              <MathDisplay math="h_k = [P_k,\, D_k]" display={false} /> untuk 5
              perangkat kos (termasuk multi-mode laptop &amp; siklus termostat
              setrika).
            </p>
          </div>
        </div>
      </div>

      {/* Persamaan 2: Teorema Rank-Nullity & Bounded NNLS Coordinate Projection */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-500/20 text-[var(--info)] font-bold text-xs">
            2
          </span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Rank–Nullity, Proyeksi Koordinat Bounded NNLS, &amp; Fondasi Lee–Seung
          </h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Karena jumlah peralatan <MathDisplay math="K = 5" display={false} />{" "}
          lebih besar dari jumlah fitur independen{" "}
          <MathDisplay math="M = 2" display={false} />, berdasarkan{" "}
          <strong>Teorema Rank–Nullity</strong> berlaku{" "}
          <MathDisplay math="\operatorname{rank}(H) \le 2" display={false} /> dan
          ruang nol berdimensi minimal 3, sehingga sistem{" "}
          <MathDisplay math="v = wH" display={false} /> bersifat{" "}
          <em>underdetermined</em> (tak unik). Untuk menjaga identitas perangkat
          serta menghindari solusi padat yang tidak fisik, solver Wattara memilih
          subset kandidat <MathDisplay math="S" display={false} /> (maksimal satu
          mode per perangkat) dan memperbarui tiap koordinat dengan proyeksi
          ortogonal berbatas (45 sapuan):
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="w_k \leftarrow \operatorname{clip}_{[1-\tau_k,\, 1+\tau_k]}\!\left(\frac{b_k^{\mathsf{T}}\!\left(\tilde{v} - \sum_{l \ne k} w_l b_l\right)}{\|b_k\|_2^2}\right), \qquad \tilde{v} = \begin{bmatrix} \dfrac{P}{\sigma_P} & \dfrac{D}{\sigma_D} \end{bmatrix}" />
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Kandidat terbaik dipilih menggunakan fungsi objektif dengan regularisasi
          sparsitas <MathDisplay math="\ell_0" display={false} /> dan deviasi
          nominal (kandidat dengan error kuadrat{" "}
          <MathDisplay math="> 9" display={false} /> ditolak menjadi beban tak
          teridentifikasi):
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="\min_{S,\, w}\; J(S, w) = \|\tilde{v} - w B_S\|_2^2 + 0.9\,|S| + 0.08 \sum_{k \in S} \left(\frac{w_k - 1}{0.2}\right)^2" />
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1">
          Sebagai pembanding teoretis, formulasi NMF klasik Lee &amp; Seung (2001)
          meminimalkan norma Frobenius{" "}
          <MathDisplay math="\frac{1}{2}\|V - WH\|_F^2" display={false} /> melalui
          aturan multiplikatif berikut — tetapi tanpa penguncian{" "}
          <MathDisplay math="H" display={false} /> dan penalti spasitas, solusi
          cenderung menyebar ke seluruh basis dan dapat menukar identitas kolom:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="katex-box">
            <div className="text-[11px] font-mono text-[var(--info)] font-semibold mb-2">
              Lee–Seung — Pembaruan W (Fondasi Teori):
            </div>
            <MathDisplay math="W_{ik} \leftarrow W_{ik}\,\frac{(V H^{\mathsf{T}})_{ik}}{(W H H^{\mathsf{T}})_{ik} + \epsilon}" />
          </div>
          <div className="katex-box">
            <div className="text-[11px] font-mono text-[var(--success)] font-semibold mb-2">
              Lee–Seung — Pembaruan H (Dikunci di Wattara):
            </div>
            <MathDisplay math="H_{kj} \leftarrow H_{kj}\,\frac{(W^{\mathsf{T}} V)_{kj}}{(W^{\mathsf{T}} W H)_{kj} + \epsilon}" />
          </div>
        </div>
      </div>

      {/* Persamaan 3: Konservasi Daya Jujur dengan Residual & Tabel Matriks H Aktual */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/20 text-[var(--warning)] font-bold text-xs">
            3
          </span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Konservasi Energi dengan Residual &amp; Kamus Matriks H Aktual
          </h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Berbeda dari normalisasi paksa yang menyembunyikan error model, Wattara
          menjaga hukum kekekalan daya secara transparan dengan menyimpan selisih
          yang tidak cocok ke dalam <strong>vektor residual</strong>{" "}
          <MathDisplay math="R_i \ge 0" display={false} /> (daya model hanya
          diturunkan proporsional jika melebihi meter, tidak pernah dinaikkan
          paksa):
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="P_i^{\text{meter}} = \sum_{k=1}^{K} \widehat{P}_{i,k} + R_i, \qquad E_{i,k} = E_i^{\text{meter}} \cdot \frac{\widehat{P}_{i,k}}{P_i^{\text{meter}}}, \qquad E_{\text{residu}} = \sum_{i=1}^{N} E_i^{\text{meter}} \cdot \frac{R_i}{P_i^{\text{meter}}}" />
        </div>

        {/* Tabel Kamus H Aktual dari DEFAULT_SIGNATURES */}
        <div className="overflow-x-auto pt-3">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] uppercase bg-white/5 text-[var(--text-secondary)] border-b border-[var(--border-subtle)] font-mono">
              <tr>
                <th className="py-2.5 px-3">Perangkat Kos</th>
                <th className="py-2.5 px-3">Mode Basis</th>
                <th className="py-2.5 px-3">P (W)</th>
                <th className="py-2.5 px-3">D (VA)</th>
                <th className="py-2.5 px-3">‖hₖ‖₂ (VA)</th>
                <th className="py-2.5 px-3">cos φ</th>
                <th className="py-2.5 px-3">Toleransi τ</th>
                <th className="py-2.5 px-3">Rentang Mode</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-[var(--text-secondary)]">
              {dictionary.rows.map((row, idx) => {
                const app = KOS_APPLIANCES.find(
                  (a) => a.id === row.applianceId,
                );
                const minW = row.power * (1 - row.tolerance);
                const maxW = row.power * (1 + row.tolerance);
                return (
                  <tr key={`${row.applianceId}-${row.mode}-${idx}`}>
                    <td
                      className="py-2.5 px-3 font-semibold font-sans"
                      style={{ color: app?.color ?? "var(--text-primary)" }}
                    >
                      {row.name.replace(
                        "Charger Pompa Galon & Standby",
                        "Pompa Galon & Standby",
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-sans text-[var(--text-secondary)]">
                      {row.mode}
                    </td>
                    <td className="py-2.5 px-3">{row.power.toFixed(1)}</td>
                    <td className="py-2.5 px-3">{row.nonActive.toFixed(1)}</td>
                    <td className="py-2.5 px-3">{row.norm.toFixed(1)}</td>
                    <td className="py-2.5 px-3">{row.pf.toFixed(2)}</td>
                    <td className="py-2.5 px-3">
                      ±{Math.round(row.tolerance * 100)}%
                    </td>
                    <td className="py-2.5 px-3">
                      {minW.toFixed(0)}–{maxW.toFixed(0)} W
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-950/20 border border-indigo-500/20 text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">
            Catatan Fisik Siklus Termostat Setrika:
          </strong>{" "}
          Pada agregasi sensor per menit, setrika bimetal yang menyala-mati
          berkala menghasilkan daya rata-rata 136–264 W (mode{" "}
          <em>Siklus termostat</em>) selain fase pemanasan aktif 262–528 W.
          Menambahkan basis multi-mode pada kamus{" "}
          <MathDisplay math="H" display={false} /> dan menyesuaikan skala nonaktif{" "}
          <MathDisplay
            math="\sigma_D = \max(6,\, 0.12D,\, 0.05P)"
            display={false}
          />{" "}
          menurunkan energi tak teridentifikasi pada data nyata 13 Nov 2026 dari{" "}
          <strong>28,8% menjadi 0,3%</strong>.
        </div>
      </div>

      {/* Persamaan 4: Validasi Statistik Kecukupan Sampel Kalibrasi (n=15 vs n=30-60) */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center space-x-3">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-500/20 text-[var(--success)] font-bold text-xs">
            4
          </span>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Validasi Statistik Ukuran Sampel Training Kalibrasi (Student-t 95%)
          </h3>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Untuk menjamin vektor basis kalibrasi{" "}
          <MathDisplay math="\mathbf{h}_k = [\mathrm{median}(P_{1:n}),\, \mathrm{median}(D_{1:n})]" display={false} />{" "}
          tidak melenceng akibat ukuran sampel terlalu kecil atau beban siklis,
          Wattara menghitung margin galat relatif pada tingkat kepercayaan 95%
          (distribusi Student-<em>t</em>) serta gerbang stabilitas sebaran maksimum:
        </p>

        <div className="katex-box text-center">
          <MathDisplay math="\mathrm{RME}_{95\%}(n) = t_{0.975,\,n-1}\cdot\frac{\mathrm{CV}}{\sqrt{n}}, \qquad n_{\min}(E) = \left\lceil\left(\frac{t_{0.975,\,n-1}\cdot\mathrm{CV}}{E}\right)^2\right\rceil, \qquad \max_{1\le i\le n}\frac{|P_i - \tilde{P}|}{\tilde{P}} \le 0.25" />
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Untuk beban stabil (<MathDisplay math="\mathrm{CV} \le 5\%" display={false} />),{" "}
          <MathDisplay math="n = 15" display={false} /> (30 detik pada interval 2 detik)
          menghasilkan <MathDisplay math="\mathrm{RME}_{95\%} = \pm 0.70\%\text{--}0.95\%" display={false} />{" "}
          pada 432 jendela uji nyata PZEM-004T. Untuk beban siklis (mis. setrika
          termostat, <MathDisplay math="\mathrm{CV} = 35.25\%" display={false} />), gerbang
          sebaran 25% menolak otomatis 100% (46/46 jendela) dan mengarahkan pengguna
          memisahkan mode atau menambah durasi kalibrasi ke{" "}
          <MathDisplay math="n = 30\text{--}60" display={false} />.
        </p>
      </div>
    </div>
  );
}
