export interface TeamMember {
  id: string;
  order: string;
  name: string;
  nim: string;
  role: string;
  initials: string;
  accentColor: string;
  /**
   * Path foto di folder `public/team/`, contoh: "/team/anggota-1.jpg".
   * Biarkan kosong ("") untuk menampilkan avatar placeholder inisial.
   */
  photo: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "anggota-1",
    order: "01",
    name: "Muhammad Tier Sinyo Cahyo Utomo Suharjo",
    nim: "21113032610047",
    role: "Arsitektur Sistem, Sensor PZEM & Solver NMF",
    initials: "MT",
    accentColor: "#7040c9",
    photo: "", // Ganti ke "/team/anggota-1.jpg" saat foto sudah siap
  },
  {
    id: "anggota-2",
    order: "02",
    name: "Natan",
    nim: "NIM Placeholder · Anggota 2",
    role: "Formulasi Matematis & Analisis Matriks",
    initials: "NT",
    accentColor: "#06b6d4",
    photo: "", // Ganti ke "/team/anggota-2.jpg" saat foto sudah siap
  },
  {
    id: "anggota-3",
    order: "03",
    name: "Nama Anggota 3 (Placeholder)",
    nim: "NIM Placeholder · Anggota 3",
    role: "Pengumpulan Data & Kalibrasi Beban",
    initials: "A3",
    accentColor: "#10b981",
    photo: "", // Ganti ke "/team/anggota-3.jpg" saat foto sudah siap
  },
  {
    id: "anggota-4",
    order: "04",
    name: "Nama Anggota 4 (Placeholder)",
    nim: "NIM Placeholder · Anggota 4",
    role: "Validasi Ground Truth & Evaluasi Model",
    initials: "A4",
    accentColor: "#f59e0b",
    photo: "", // Ganti ke "/team/anggota-4.jpg" saat foto sudah siap
  },
  {
    id: "anggota-5",
    order: "05",
    name: "Nama Anggota 5 (Placeholder)",
    nim: "NIM Placeholder · Anggota 5",
    role: "Visualisasi Data & Antarmuka Web",
    initials: "A5",
    accentColor: "#ec4899",
    photo: "", // Ganti ke "/team/anggota-5.jpg" saat foto sudah siap
  },
  {
    id: "anggota-6",
    order: "06",
    name: "Nama Anggota 6 (Placeholder)",
    nim: "NIM Placeholder · Anggota 6",
    role: "Dokumentasi Artikel & Presentasi Proyek",
    initials: "A6",
    accentColor: "#6366f1",
    photo: "", // Ganti ke "/team/anggota-6.jpg" saat foto sudah siap
  },
];
