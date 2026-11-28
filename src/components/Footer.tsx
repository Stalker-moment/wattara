import Link from "next/link";
export default function Footer() {
  return (
    <footer className="academy-footer">
      <div className="footer-top">
        <div>
          <Link className="footer-brand" href="/" data-no-translate="true">
            Watt<span>ara</span>
          </Link>
          <p>
            Ruang eksperimen listrik kamar kos.
            <br />
            Aljabar linear, lewat data nyata.
          </p>
        </div>
        <div className="footer-column">
          <h2>Jelajahi eksperimen</h2>
          <Link href="/realtime">Monitor & kalibrasi</Link>
          <Link href="/riwayat">Riwayat pemakaian</Link>
        </div>
        <div className="footer-column">
          <h2>Pahami datanya</h2>
          <Link href="/teori">Metode & batasan</Link>
          <Link href="/raw-data">Data sensor</Link>
          <Link href="/hardware">Perangkat & 3D</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>Wattara · Proyek Aljabar Linear</span>
        <span>PZEM-004T × Nonnegative Matrix Factorization</span>
      </div>
    </footer>
  );
}
