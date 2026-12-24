import React from "react";
import type { Metadata } from "next";
import ModuleHeader from "@/components/ModuleHeader";
import AcademicFormulas from "@/components/AcademicFormulas";
import LinearAlgebraLab from "@/components/LinearAlgebraLab";
import CalibrationValidationProof from "@/components/CalibrationValidationProof";
import LessonNav from "@/components/LessonNav";

export const metadata: Metadata = {
  title: "Teori & Lab Aljabar Linier • Wattara",
  description:
    "Formulasi matematis Aljabar Linier, ruang vektor 2D (P, D), kemiripan kosinus matriks H, dan perbandingan Bounded NNLS vs Lee-Seung NMF",
};

export default function TeoriPage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        moduleNumber="03"
        badgeText="Landasan Aljabar Linier"
        title="Teori, Geometri Vektor, &amp; Lab Matriks"
        description="Eksplorasi ruang fitur 2D (P, D), struktur matriks kamus H (rank, singular values, kemiripan kosinus), perbandingan solver Bounded NNLS vs Lee–Seung NMF, serta formulasi matematis lengkapnya."
      />

      <aside className="method-note">
        <h2>Ringkasan model yang berjalan di Wattara</h2>
        <p>
          Monitor dan Riwayat memakai kamus H tetap (multi-mode per perangkat)
          dan coordinate descent bounded NNLS untuk mencari aktivasi W. Kombinasi
          dengan lebih sedikit perangkat mendapat penalti spasitas lebih kecil
          sehingga solusi tetap realistis pada sistem underdetermined (5 alat, 2
          fitur).
        </p>
        <p>
          Fitur yang dicocokkan adalah P dan D = √(S² − P²). D adalah daya
          nonaktif; untuk charger nonlinear, D tidak sama dengan Q reaktif
          murni. Hanya data per menit yang diurai; agregat jam sampai tahun
          tetap ditampilkan sebagai energi meter tanpa menebak identitas alat.
        </p>
        <a
          href="https://www.cs.cmu.edu/~zkolter/pubs/kolter-nips10.pdf"
          target="_blank"
          rel="noreferrer"
        >
          Rujukan: Kolter, Batra &amp; Ng, Energy Disaggregation via
          Discriminative Sparse Coding (2010) ↗
        </a>
      </aside>

      <LinearAlgebraLab />

      <CalibrationValidationProof />

      <AcademicFormulas />

      <LessonNav current={3} />
    </div>
  );
}
