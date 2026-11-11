import Link from "next/link";
import {
  ArrowRight,
  Activity,
  Layers,
  BookOpen,
  Database,
  SlidersHorizontal,
} from "lucide-react";
import ConceptPreview from "@/components/ConceptPreview";
const modules = [
  {
    href: "/realtime",
    title: "Ikuti listrik yang sedang dipakai.",
    type: "Monitor & kalibrasi",
    description:
      "Baca jejak daya sensor, periksa perkiraan perangkat, lalu kenalkan pola beban kosmu.",
    icon: Activity,
    cta: "Buka monitor",
    cover: "trace",
  },
  {
    href: "/riwayat",
    title: "Lihat pemakaian dari waktu ke waktu.",
    type: "Riwayat energi",
    description:
      "Telusuri data per menit, kontribusi perangkat, dan energi yang belum teridentifikasi.",
    icon: Layers,
    cta: "Telusuri riwayat",
    cover: "bars",
  },
  {
    href: "/teori",
    title: "Pahami aljabar di balik estimasi.",
    type: "Metode & matematika",
    description:
      "Kenali matriks V, W, dan H, cara solver bekerja, serta batas informasi dari satu sensor.",
    icon: BookOpen,
    cta: "Pelajari metodenya",
    cover: "matrix",
  },
  {
    href: "/raw-data",
    title: "Periksa langsung angka sensornya.",
    type: "Eksplorasi data",
    description:
      "Bandingkan pembacaan sensor dan keluaran model melalui tabel dan JSON yang bisa diunduh.",
    icon: Database,
    cta: "Periksa data",
    cover: "table",
  },
];
function Cover({ kind }: { kind: string }) {
  return (
    <div className={`course-cover ${kind}-cover`} aria-hidden="true">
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
                ["08:00", "42.0", "0.20", "0.95"],
                ["08:01", "94.0", "0.46", "0.93"],
                ["08:02", "350.0", "1.59", "1.00"],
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
              : "Data terukur → pemeriksaan hasil"}{" "}
        · ilustrasi
      </span>
    </div>
  );
}
export default function Home() {
  return (
    <div className="academy-home">
      <section className="academy-hero">
        <p className="hero-kicker">
          <BookOpen size={15} /> Aljabar linear, lewat listrik sehari-hari.
        </p>
        <h1>
          Satu sensor.
          <br />
          Kenali <span>pola bebannya.</span>
        </h1>
        <p>
          Dari pembacaan PZEM-004T sampai faktorisasi matriks NMF. Pantau
          listrik kos, kalibrasikan perangkat, dan pahami cara model mengurai
          dayanya.
        </p>
        <div className="hero-actions">
          <Link className="btn-primary" href="/realtime">
            Buka monitor <ArrowRight size={16} />
          </Link>
          <a className="btn-ghost" href="#pilih-percobaan">
            Jelajahi eksperimen
          </a>
        </div>
      </section>
      <ConceptPreview />
      <section className="academy-section" id="pilih-percobaan">
        <div className="section-title">
          <p className="eyebrow">Wattara / Energi kos</p>
          <h2>
            Satu sensor.
            <br />
            Empat cara membaca datanya.
          </h2>
          <p>
            Mulai dari pengukuran, lanjutkan dengan penjelasan dan pemeriksaan
            hasil.
          </p>
        </div>
        <div className="course-grid">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link className="course-card" href={m.href} key={m.href}>
                <Cover kind={m.cover} />
                <div className="course-copy">
                  <p className="course-type">
                    <Icon size={14} />
                    {m.type}
                  </p>
                  <h3>{m.title}</h3>
                  <p>{m.description}</p>
                  <span className="course-link">
                    {m.cta}
                    <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="practice-banner">
        <div className="practice-visual">
          <SlidersHorizontal size={25} />
        </div>
        <div>
          <p className="course-type">Mulai dari perangkatmu sendiri</p>
          <h3>Profil yang baik dimulai dari pengukuran.</h3>
          <p>
            Kalibrasikan satu beban pada satu waktu. Bedakan laptop saat baterai
            penuh dan saat mengisi.
          </p>
        </div>
        <Link href="/realtime#kalibrasi" className="btn-primary">
          Kalibrasi perangkat <ArrowRight size={15} />
        </Link>
      </section>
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
