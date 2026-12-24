export interface TeamMember {
  id: string;
  order: string;
  name: string;
  nim: string;
  initials: string;
  accentColor: string;
  /**
   * Path foto di folder `public/team/`, contoh: "/team/21113032610047.jpg".
   * Biarkan kosong ("") untuk menampilkan avatar placeholder inisial.
   */
  photo: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "anggota-1",
    order: "01",
    name: "Muhammad Sahrul Nabawi",
    nim: "21113032610045",
    initials: "MS",
    accentColor: "#10b981",
    photo: "/team/21113032610045.jpg",
  },
  {
    id: "anggota-2",
    order: "02",
    name: "Muhammad Singgih",
    nim: "21113032610046",
    initials: "MG",
    accentColor: "#6366f1",
    photo: "/team/21113032610046.jpg",
  },
  {
    id: "anggota-3",
    order: "03",
    name: "Muhammad Tier Sinyo Cahyo Utomo Suharjo",
    nim: "21113032610047",
    initials: "MT",
    accentColor: "#166558",
    photo: "/team/21113032610047.jpg",
  },
  {
    id: "anggota-4",
    order: "04",
    name: "Muhammad Zayyinul Fachri",
    nim: "21113032610048",
    initials: "MZ",
    accentColor: "#7040c9",
    photo: "/team/21113032610048.jpg",
  },
  {
    id: "anggota-5",
    order: "05",
    name: "Nadiya Shidqiya Hania",
    nim: "21113032610049",
    initials: "NS",
    accentColor: "#b85233",
    photo: "/team/21113032610049.jpg",
  },
  {
    id: "anggota-6",
    order: "06",
    name: "Natanael Akenanda Lie",
    nim: "21113032610050",
    initials: "NA",
    accentColor: "#0e7490",
    photo: "/team/21113032610050.jpg",
  },
];
