import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

const modules = [
  ["/", "Beranda & Pengantar"],
  ["/realtime", "Telemetri Realtime PZEM"],
  ["/riwayat", "Disagregasi ALIN (NMF)"],
  ["/teori", "Teori KaTeX & Formulasi"],
  ["/raw-data", "Inspeksi Data Mentah"],
  ["/hardware", "Perangkat & Inspektor 3D"],
];

export default function LessonNav({ current }: { current: number }) {
  return (
    <nav className="lesson-nav mt-12 pt-6 border-t border-[var(--border-subtle)] flex justify-between items-center" aria-label="Lanjut Belajar">
      <div>
        {current > 0 && (
          <Link
            href={modules[current - 1][0]}
            className="group flex flex-col text-left text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition"
          >
            <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1 group-hover:text-[var(--accent)]">
              <ArrowLeft className="w-3 h-3 group-hover:-translate-x-0.5 transition" /> Sebelumnya
            </span>
            <span className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] mt-0.5">
              {modules[current - 1][1]}
            </span>
          </Link>
        )}
      </div>
      <div>
        {current < modules.length - 1 && (
          <Link
            href={modules[current + 1][0]}
            className="group flex flex-col text-right text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition"
          >
            <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center justify-end gap-1 group-hover:text-[var(--accent)]">
              Berikutnya <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition" />
            </span>
            <span className="font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] mt-0.5">
              {modules[current + 1][1]}
            </span>
          </Link>
        )}
      </div>
    </nav>
  );
}

