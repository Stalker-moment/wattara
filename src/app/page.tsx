import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Activity,
  Layers,
  BookOpen,
  Database,
  SlidersHorizontal,
  Box,
} from "lucide-react";
import ConceptPreview from "@/components/ConceptPreview";
import LandingPrinciples from "@/components/LandingPrinciples";
import TeamSection from "@/components/TeamSection";
import Reveal from "@/components/Reveal";

const modules = [
  {
    href: "/realtime",
    title: "Ikuti listrik yang sedang dipakai.",
    type: "01 · Monitor & kalibrasi",
    description:
      "Baca jejak daya sensor tiap 2 detik, kalibrasikan perangkat kosmu, dan uji akurasi deteksi lewat Confusion Matrix.",
    icon: Activity,
    cta: "Buka monitor",
    cover: "trace",
  },
  {
    href: "/riwayat",
    title: "Lihat pemakaian dari waktu ke waktu.",
    type: "02 · Riwayat & animasi solver",
    description:
      "Telusuri 1.440 menit sehari penuh, haluskan transisi termostat, dan putar proyeksi matriks langkah demi langkah.",
    icon: Layers,
    cta: "Telusuri riwayat",
    cover: "bars",
  },
  {
    href: "/teori",
    title: "Pahami aljabar di balik estimasi.",
    type: "03 · Metode & lab vektor",
    description:
      "Eksplorasi plot vektor 2D (P, D), heatmap kemiripan kosinus matriks H, dan perbandingan Bounded NNLS vs Lee–Seung.",
    icon: BookOpen,
    cta: "Pelajari metodenya",
    cover: "matrix",
  },
  {
    href: "/raw-data",
    title: "Periksa langsung angka sensornya.",
    type: "04 · Audit data mentah",
    description:
      "Bandingkan pembacaan detik PZEM-004T dan keluaran model melalui tabel serta JSON yang dapat diunduh.",
    icon: Database,
    cta: "Periksa data",
    cover: "table",
  },
  {
    href: "/hardware",
    title: "Foto alat jadi, skematik, dan model 3D.",
    type: "05 · Perangkat keras & 3D",
    description:
      "Lihat foto nyata prototipe Wattara yang terpasang di kamar kos, putar model 3D dengan Explode View, telusuri diagram kabel riil, dan unduh berkas skematik maupun CAD.",
    icon: Box,
    cta: "Buka inspektor 3D",
    cover: "hardware",
    wide: true,
  },
];

const facts = [
  { value: "1 → 5", label: "Satu sensor PZEM-004T mengurai lima beban kos" },
  { value: "1.440", label: "Menit per hari dianalisis tanpa tebakan agregat" },
  { value: "0,3%", label: "Residual 13 Nov setelah multi-mode termostat setrika" },
  { value: "rank 2", label: "Ruang fitur [P, D] dengan transparansi ambiguitas" },
];

function Cover({ kind }: { kind: string }) {
  return (
    <div className={`course-cover ed-cover ${kind}-cover`} aria-hidden="true">
      {kind === "trace" ? (
        <svg viewBox="0 0 440 220">
          <path
            d="M45 38v142h350M45 80h350M45 130h350"
            stroke="var(--border-default)"
            fill="none"
          />
          <path
            d="M45 170h50v-65h68v12h55V65h90v55h87"
            stroke="var(--accent)"
            strokeWidth="2.5"
            fill="none"
          />
          <circle cx="395" cy="120" r="5" fill="var(--accent)" />
          <text x="48" y="26" fill="var(--text-muted)" fontSize="10">
            DAYA / W
          </text>
          <text x="335" y="204" fill="var(--text-muted)" fontSize="10">
            WAKTU →
          </text>
        </svg>
      ) : kind === "bars" ? (
        <div className="cover-bars">
          {[
            0.3, 0.5, 0.75, 0.6, 0.9, 0.65, 0.45, 0.7, 0.85, 0.55, 0.4, 0.6,
          ].map((h, i) => (
            <div key={i} style={{ height: `${h * 100}%` }}>
              <i />
              <i />
              <i />
            </div>
          ))}
        </div>
      ) : kind === "matrix" ? (
        <div className="cover-equation">
          <div>
            <b>V</b>
            <span>pengukuran</span>
          </div>
          <em>≈</em>
          <div>
            <b>W</b>
            <span>aktivasi</span>
          </div>
          <em>×</em>
          <div>
            <b>H</b>
            <span>tanda tangan</span>
          </div>
        </div>
      ) : kind === "hardware" ? (
        <div className="cover-hardware cover-hardware-duo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hardware/wattara_real_power.jpg"
            alt="Foto Asli Prototipe Wattara Terpasang"
            className="cover-hw-real"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hardware/wattara_v2_3d_exploded.png"
            alt="Model 3D Exploded Prototipe Wattara v2"
            className="cover-hw-3d"
          />
        </div>
      ) : (
        <div className="cover-table">
          <div>
            <Database size={13} /> Telemetri / PZEM-004T
          </div>
          <table>
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Daya</th>
                <th>Arus</th>
                <th>PF</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["09:01", "364.7", "1.75", "0.98"],
                ["09:10", "222.4", "1.10", "0.96"],
                ["12:43", "241.5", "1.14", "0.97"],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((v, i) => (
                    <td key={i}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <span className="cover-caption">
        {kind === "trace"
          ? "Pembacaan sensor → jejak daya"
          : kind === "bars"
            ? "Energi terukur → estimasi kontribusi"
            : kind === "matrix"
              ? "Faktorisasi matriks nonnegatif"
              : kind === "hardware"
                ? "Foto alat jadi · Model 3D Explode · Skematik"
                : "Data terukur → pemeriksaan hasil"}
      </span>
    </div>
  );
}

export default function Home() {
  return (
    <div className="academy-home ed-home">
      {/* Open, borderless editorial hero — calm typography & generous whitespace */}
      <section className="ed-hero">
        <p className="ed-eyebrow">Aljabar Linier · Eksperimen Energi Kos</p>
        <h1>
          Satu sensor.
          <br />
          Kenali <span>pola bebannya.</span>
        </h1>
        <p className="ed-hero-lead">
          Dari pembacaan PZEM-004T sampai faktorisasi matriks nonnegatif.
          Pantau listrik kos, kalibrasikan perangkat, dan pahami cara aljabar
          linier mengurai dayanya.
        </p>
        <div className="hero-actions ed-hero-actions">
          <Link className="btn-primary ed-pill" href="/realtime">
            Buka monitor <ArrowRight size={15} />
          </Link>
          <a className="btn-ghost ed-pill" href="#pilih-percobaan">
            Jelajahi eksperimen
          </a>
        </div>

        {/* Hairline typographic summary strip (no heavy boxes) */}
        <dl className="ed-facts" aria-label="Ringkasan eksperimen">
          {facts.map((fact) => (
            <div key={fact.value}>
              <dt className="mono">{fact.value}</dt>
              <dd>{fact.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Interactive linear-combination preview */}
      <Reveal>
        <ConceptPreview />
      </Reveal>

      {/* Clean 2x2 editorial module grid */}
      <section className="ed-section" id="pilih-percobaan">
        <Reveal>
          <div className="ed-section-head">
            <div>
              <p className="ed-eyebrow">Wattara · Ruang Kerja</p>
              <h2>
                Satu sensor.
                <br />
                Dari perangkat keras hingga datanya.
              </h2>
            </div>
            <p className="ed-section-lead">
              Mulai dari pengukuran langsung, riwayat sehari penuh, lab vektor,
              audit angka mentah, hingga inspeksi perangkat keras 3D.
            </p>
          </div>
        </Reveal>

        <div className="ed-module-grid">
          {modules.map((m, idx) => {
            const Icon = m.icon;
            return (
              <Reveal
                key={m.href}
                delay={idx * 60}
                className={m.wide ? "ed-module-span-2" : undefined}
              >
                <Link
                  className={`ed-module-card ${m.wide ? "is-wide" : ""}`}
                  href={m.href}
                >
                  <Cover kind={m.cover} />
                  <div className="ed-module-body">
                    <div className="ed-module-meta">
                      <span className="course-type">
                        <Icon size={14} />
                        {m.type}
                      </span>
                      <span className="ed-arrow" aria-hidden="true">
                        <ArrowUpRight size={16} />
                      </span>
                    </div>
                    <h3>{m.title}</h3>
                    <p>{m.description}</p>
                    <span className="course-link">
                      {m.cta}
                      <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* Clean hairline principles accordion */}
      <Reveal>
        <LandingPrinciples />
      </Reveal>

      {/* Quiet calibration callout */}
      <Reveal>
        <section className="practice-banner ed-banner">
          <div className="practice-visual">
            <SlidersHorizontal size={23} />
          </div>
          <div>
            <p className="course-type">Mulai dari perangkatmu sendiri</p>
            <h3>Profil yang baik dimulai dari pengukuran.</h3>
            <p>
              Kalibrasikan satu beban pada satu waktu, simpan sebagai JSON, lalu
              uji akurasinya di Riwayat dan Evaluasi Ground Truth.
            </p>
          </div>
          <Link href="/realtime#kalibrasi" className="btn-primary ed-pill">
            Kalibrasi perangkat <ArrowRight size={15} />
          </Link>
        </section>
      </Reveal>

      {/* 6-member student team profiles */}
      <TeamSection />

      {/* Quiet academic closing note */}
      <div className="closing-note">
        <BookOpen size={18} />
        <p>
          Kesesuaian total daya belum membuktikan identitas perangkat. Hasil
          yang ambigu dan daya yang belum dikenali tetap ditampilkan agar bisa
          diperiksa.
        </p>
        <Link className="text-link" href="/teori">
          Baca batasannya <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
