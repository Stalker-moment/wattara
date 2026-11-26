"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";

const PRINCIPLES = [
  {
    id: "conservation",
    number: "01",
    title: "Konservasi energi tanpa rekonsiliasi paksa",
    summary:
      "Daya model tidak pernah dinaikkan paksa agar terlihat 100% cocok dengan meter.",
    detail:
      "Beban di luar kamus tanda tangan H dicatat secara terbuka pada vektor residual Rᵢ ≥ 0 sehingga hukum kekekalan daya P = ΣP̂_k + Rᵢ selalu terjaga eksak.",
    href: "/riwayat",
    linkText: "Lihat proporsi residual di Riwayat",
  },
  {
    id: "ambiguity",
    number: "02",
    title: "Ambiguitas dinyatakan secara terbuka",
    summary:
      "Dua fitur listrik [P, D] untuk lima peralatan (rank H = 2) tidak menjamin solusi tunggal.",
    detail:
      "Ketika dua kombinasi perangkat memiliki skor objektif J yang sangat dekat — misalnya Charger HP dan Charger Laptop ringan (cos θ ≈ 0,999) — solver menampilkan status ambigu beserta daftar alternatifnya.",
    href: "/teori",
    linkText: "Uji kemiripan kosinus di halaman Metode",
  },
  {
    id: "granularity",
    number: "03",
    title: "Tidak menebak perangkat dari agregat periode besar",
    summary:
      "Hanya data resolusi menit dan realtime 2 detik yang diurai ke masing-masing perangkat.",
    detail:
      "Ringkasan jam, hari, bulan, dan tahun ditampilkan murni sebagai energi meter (kWh) dan estimasi biaya karena nilai rata-rata periode besar tidak dapat membedakan perangkat yang menyala bergantian.",
    href: "/raw-data",
    linkText: "Periksa data mentah & log sensor",
  },
  {
    id: "calibration",
    number: "04",
    title: "Kalibrasi lokal dan evaluasi Ground Truth terukur",
    summary:
      "Kamus nominal hanyalah titik awal; akurasi deteksi diuji melalui Confusion Matrix.",
    detail:
      "Pengguna dapat merekam 15 sampel stabil per perangkat, mengekspor atau mengimpor profil JSON, menerapkannya ke Riwayat, serta mencatat label aktual untuk menghitung Precision, Recall, dan F1-Score.",
    href: "/realtime#validasi-ground-truth",
    linkText: "Buka kalibrasi & uji Ground Truth",
  },
];

export default function LandingPrinciples() {
  const [openId, setOpenId] = useState<string>("conservation");

  return (
    <section
      className="ed-section ed-principles"
      aria-labelledby="principles-title"
    >
      <div className="ed-principles-grid">
        <div className="ed-principles-head">
          <p className="ed-eyebrow">Prinsip &amp; Batasan</p>
          <h2 id="principles-title">
            Jujur terhadap batas informasi satu sensor.
          </h2>
          <p>
            Kesesuaian total daya belum membuktikan identitas perangkat. Empat
            prinsip berikut menjaga setiap angka tetap dapat diaudit.
          </p>
          <Link className="text-link" href="/teori">
            Baca formulasi lengkap <ArrowRight size={14} />
          </Link>
        </div>

        <div className="ed-accordion">
          {PRINCIPLES.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`ed-accordion-row ${isOpen ? "is-open" : ""}`}
              >
                <button
                  type="button"
                  className="ed-accordion-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`principle-panel-${item.id}`}
                  onClick={() => setOpenId(isOpen ? "" : item.id)}
                >
                  <span className="ed-accordion-num mono">{item.number}</span>
                  <span className="ed-accordion-copy">
                    <strong>{item.title}</strong>
                    <small>{item.summary}</small>
                  </span>
                  <span className="ed-accordion-plus" aria-hidden="true">
                    <Plus size={16} />
                  </span>
                </button>
                <div
                  id={`principle-panel-${item.id}`}
                  className="ed-accordion-panel"
                >
                  <div className="ed-accordion-inner">
                    <p>{item.detail}</p>
                    <Link href={item.href} className="text-link">
                      {item.linkText} <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
