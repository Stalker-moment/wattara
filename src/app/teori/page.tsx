import React from "react";
import type { Metadata } from "next";
import ModuleHeader from "@/components/ModuleHeader";
import AcademicFormulas from "@/components/AcademicFormulas";
import LessonNav from "@/components/LessonNav";

export const metadata: Metadata = {
  title: "Teori & KaTeX • Wattara",
  description:
    "Formulasi matematis Aljabar Linier, Non-Negative Matrix Factorization, dan pembuktian konvergensi NILM",
};

export default function TeoriPage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        moduleNumber="03"
        badgeText="Landasan KaTeX"
        title="Teori & Formulasi Matematis Aljabar Linier"
        description="Penjelasan akademis komprehensif mengenai formulasi matematis NILM, Hukum Kirchhoff Daya, matriks basis tanda tangan beban H, matriks aktivasi W, fungsi objektif Frobenius, dan aturan pembaruan multiplikatif Lee & Seung."
      />

      <aside className="method-note">
        <h2>Metode pada versi eksperimen</h2>
        <p>
          Monitor menggunakan kamus H tetap, pilihan satu mode per perangkat,
          dan bounded nonnegative least squares untuk mencari W. Kombinasi
          dengan lebih sedikit perangkat mendapat penalti lebih kecil. Ini
          pengembangan model NMF tersupervisi; rumus Lee–Seung di bawah adalah
          fondasi, bukan solver persis yang dijalankan monitor.
        </p>
        <p>
          Fitur yang dicocokkan adalah P dan D = √(S² − P²). D adalah daya
          nonaktif; untuk charger nonlinear, D tidak sama dengan Q reaktif
          murni. Penjumlahannya merupakan pendekatan, sehingga perlu validasi
          kombinasi nyata. Hanya data per menit yang diurai; agregat jam sampai
          tahun tetap ditandai belum teridentifikasi.
        </p>
        <p>
          Profil kalibrasi browser dipakai pada monitor realtime. Riwayat
          memakai kamus nominal. Persentase energi teridentifikasi bukan akurasi
          klasifikasi. Ukur precision / recall menggunakan catatan nyala
          perangkat sebagai ground truth.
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
      <AcademicFormulas />

      <LessonNav current={3} />
    </div>
  );
}
