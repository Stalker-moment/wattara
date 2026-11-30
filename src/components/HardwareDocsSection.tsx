"use client";

import { useState } from "react";
import { Download, ZoomIn, ZoomOut, RotateCcw, Maximize2, X, Camera } from "lucide-react";

type DocTab = "wiring" | "schematic" | "renders";

const REAL_PHOTOS = [
  {
    src: "/hardware/wattara_real_power.jpg",
    badge: "Foto Asli · Telemetri Aktif",
    title: "Mode Monitoring Daya Real-Time",
    caption:
      "Unit Wattara terpasang aktif di dinding kamar kos — menampilkan 218,8 V · 1,10 A · 222 W · 50,0 Hz · 100,73 kWh · PF 0,93 serta bar kapasitas beban 49% langsung pada LCD 20×4.",
  },
  {
    src: "/hardware/wattara_real_menu.jpg",
    badge: "Foto Asli · Antarmuka Lokal",
    title: "Menu Navigasi Keypad 4×3",
    caption:
      "Tampilan menu lokal (1. DEVICES · 25°C · 225 W) yang dapat dinavigasi langsung menggunakan tombol [4]<, [5]OK, dan [6]> tanpa perlu membuka aplikasi web.",
  },
];

const PINOUT = [
  { subsystem: "PZEM-004T v3.0", pins: "GPIO 16 (RX2) · GPIO 17 (TX2)", bus: "UART2 · 9600 bps · 5V" },
  { subsystem: "LCD 20×4 I²C", pins: "GPIO 21 (SDA) · GPIO 22 (SCL)", bus: "I²C 0x27 · 5V" },
  { subsystem: "Keypad Matriks 4×3", pins: "R: 13, 12, 14, 27 · C: 26, 25, 33", bus: "GPIO Digital 3,3V" },
  { subsystem: "Sensor Cahaya LDR", pins: "GPIO 34 (ADC1_CH6)", bus: "Analog / Digital 3,3V" },
  { subsystem: "Catu Daya DC", pins: "DC Barrel Jack (Base Plate)", bus: "Adaptor Eksternal 12V → 5V / 3,3V" },
  { subsystem: "Distribusi AC 220V", pins: "Steker Broco → TB-1504 → Outbow", bus: "CT 100A pada 1 kabel Fasa (L)" },
];

const RENDERS = [
  {
    src: "/hardware/wattara_v2_3d_hero_power.png",
    title: "Tampilan Utuh Prototipe v2",
    caption: "Enclosure IP65 tutup transparan, LCD 20×4, Keypad 4×3, Steker Broco, Adaptor 12V, dan Outbow Broco.",
  },
  {
    src: "/hardware/wattara_v2_3d_internal_open.png",
    title: "Tata Letak Internal (Tutup Terbuka)",
    caption: "Pemisahan posisi modul PZEM-004T, Terminal 4-Pole TB-1504, CT 100A, dan ESP32 Base Plate.",
  },
  {
    src: "/hardware/wattara_v2_3d_exploded.png",
    title: "Susunan Mekanis (Exploded Render)",
    caption: "Urutan perakitan dari bodi enclosure, PCB internal, LCD, tutup bening, baut sudut, hingga keypad depan.",
  },
];

export default function HardwareDocsSection() {
  const [tab, setTab] = useState<DocTab>("wiring");
  const [zoom, setZoom] = useState(1);
  const [lightboxSrc, setLightboxSrc] = useState<{ src: string; title: string } | null>(null);

  const activeImg =
    tab === "wiring"
      ? {
          src: "/hardware/wattara_wiring_real_v2.png",
          title: "Diagram Jalur Kabel Komponen Riil (Revisi v2)",
          note: "Jalur tegangan tinggi AC 220V (Steker Broco → TB-1504 → CT 100A 1-kabel fasa → Outbow Broco) terpisah dari jalur DC 12V/5V/3,3V.",
        }
      : {
          src: "/hardware/wattara_schematic_v2.png",
          title: "Skematik Rangkaian Lengkap (Revisi v2)",
          note: "Skematik teknik lengkap mencakup jalur distribusi AC 220V langsung, catu daya 12V Base Plate, mikrokontroler ESP32, serta antarmuka lokal.",
        };

  return (
    <>
      {/* Real Physical As-Built Hardware Photos */}
      <section className="hw-real-section" aria-label="Foto Prototipe Fisik Alat Jadi">
        <div className="hw-docs-head">
          <div>
            <p className="eyebrow">Prototipe Fisik · Terpasang</p>
            <h2>Foto Alat Jadi di Lapangan</h2>
          </div>
          <p className="muted hw-real-lead">
            Dokumentasi langsung unit Wattara yang telah dirakit dan beroperasi aktif di kamar kos — bukan sekadar render 3D. Klik foto untuk memperbesar.
          </p>
        </div>

        <div className="hw-real-grid">
          {REAL_PHOTOS.map((photo) => (
            <figure
              key={photo.src}
              className="hw-real-card"
              onClick={() => setLightboxSrc({ src: photo.src, title: photo.title })}
            >
              <div className="hw-real-media">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.src} alt={photo.title} />
                <span className="hw-real-badge">
                  <Camera size={12} />
                  {photo.badge}
                </span>
                <span className="hw-real-expand" aria-hidden="true">
                  <Maximize2 size={14} />
                </span>
              </div>
              <figcaption>
                <strong>{photo.title}</strong>
                <span>{photo.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="hw-docs-section" aria-label="Dokumentasi Rangkaian & Skematik">
      <div className="hw-docs-head">
        <div>
          <p className="eyebrow">Dokumentasi Rangkaian</p>
          <h2>Wiring, Skematik & Spesifikasi</h2>
        </div>

        <div className="hw-tab-bar" role="tablist" aria-label="Pilih dokumen hardware">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "wiring"}
            className={`hw-tab ${tab === "wiring" ? "is-active" : ""}`}
            onClick={() => {
              setTab("wiring");
              setZoom(1);
            }}
          >
            Diagram Kabel
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "schematic"}
            className={`hw-tab ${tab === "schematic" ? "is-active" : ""}`}
            onClick={() => {
              setTab("schematic");
              setZoom(1);
            }}
          >
            Skematik
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "renders"}
            className={`hw-tab ${tab === "renders" ? "is-active" : ""}`}
            onClick={() => setTab("renders")}
          >
            Render Studio
          </button>
        </div>
      </div>

      {tab !== "renders" ? (
        <div className="hw-sheet-card">
          <div className="hw-sheet-toolbar">
            <div>
              <strong>{activeImg.title}</strong>
              <p className="muted" style={{ marginTop: 2 }}>
                {activeImg.note}
              </p>
            </div>
            <div className="hw-sheet-actions">
              <button
                type="button"
                className="hw-chip"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
                disabled={zoom <= 1}
                aria-label="Perkecil"
              >
                <ZoomOut size={14} />
              </button>
              <span className="mono hw-zoom-label">{Math.round(zoom * 100)}%</span>
              <button
                type="button"
                className="hw-chip"
                onClick={() => setZoom((z) => Math.min(2.75, Number((z + 0.35).toFixed(2))))}
                aria-label="Perbesar"
              >
                <ZoomIn size={14} />
              </button>
              {zoom > 1 && (
                <button
                  type="button"
                  className="hw-chip"
                  onClick={() => setZoom(1)}
                  aria-label="Reset zoom"
                >
                  <RotateCcw size={14} />
                </button>
              )}
              <button
                type="button"
                className="hw-chip"
                onClick={() => setLightboxSrc({ src: activeImg.src, title: activeImg.title })}
                aria-label="Layar penuh"
              >
                <Maximize2 size={14} />
              </button>
            </div>
          </div>

          <div className="hw-sheet-viewport">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeImg.src}
              alt={activeImg.title}
              style={{ width: `${zoom * 100}%`, maxWidth: "none" }}
              className="hw-sheet-img"
            />
          </div>
        </div>
      ) : (
        <div className="hw-renders-grid">
          {RENDERS.map((r) => (
            <figure
              key={r.src}
              className="hw-render-card"
              onClick={() => setLightboxSrc({ src: r.src, title: r.title })}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.src} alt={r.title} />
              <figcaption>
                <strong>{r.title}</strong>
                <span>{r.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {/* Pinout & Downloads */}
      <div className="hw-meta-grid">
        <div className="hw-meta-card">
          <h3>Pemetaan Pin & Jalur</h3>
          <div className="hw-pin-table-wrap">
            <table className="hw-pin-table">
              <thead>
                <tr>
                  <th>Subsistem</th>
                  <th>Pin / Koneksi</th>
                  <th>Protokol / Catu</th>
                </tr>
              </thead>
              <tbody>
                {PINOUT.map((row) => (
                  <tr key={row.subsystem}>
                    <td>
                      <strong>{row.subsystem}</strong>
                    </td>
                    <td className="mono">{row.pins}</td>
                    <td>{row.bus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="hw-meta-card">
          <h3>Unduh Berkas Desain</h3>
          <p className="muted" style={{ marginBottom: 14 }}>
            Seluruh berkas perangkat keras revisi v2 (jalur AC langsung tanpa relay) siap digunakan untuk inspeksi atau fabrikasi ulang.
          </p>
          <div className="hw-download-list">
            <a href="/hardware/wattara_enclosure_v2.glb" download className="hw-dl-link">
              <Download size={15} />
              <span>Model 3D Interaktif (.glb)</span>
            </a>
            <a href="/hardware/wattara_enclosure_v2.step" download className="hw-dl-link">
              <Download size={15} />
              <span>CAD Autodesk Fusion (.step)</span>
            </a>
            <a href="/hardware/wattara_wiring_real_v2.png" download className="hw-dl-link">
              <Download size={15} />
              <span>Diagram Kabel 4K (.png)</span>
            </a>
            <a href="/hardware/wattara_schematic_v2.pdf" download className="hw-dl-link">
              <Download size={15} />
              <span>Skematik Rangkaian (.pdf)</span>
            </a>
            <a href="/hardware/wattara_bom_v2.csv" download className="hw-dl-link">
              <Download size={15} />
              <span>Daftar Komponen / BOM (.csv)</span>
            </a>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxSrc && (
        <div
          className="hw-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxSrc.title}
          onClick={() => setLightboxSrc(null)}
        >
          <div className="hw-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <div className="hw-lightbox-bar">
              <strong>{lightboxSrc.title}</strong>
              <button
                type="button"
                className="hw-chip"
                onClick={() => setLightboxSrc(null)}
                aria-label="Tutup pratinjau"
              >
                <X size={16} />
                <span>Tutup</span>
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightboxSrc.src} alt={lightboxSrc.title} />
          </div>
        </div>
      )}
    </section>
    </>
  );
}
