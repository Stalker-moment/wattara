import { ApplianceInfo } from "@/types/alin";

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://gardenapi.tierkun.my.id";
export const KOS_DEVICE_ID = "35e824b5-8bd4-4bc1-b023-a133f7388259";

export const PLN_RATE_PER_KWH = 1444.70;

export const KOS_APPLIANCES: ApplianceInfo[] = [
  {
    id: "kipas_angin",
    name: "Kipas Angin",
    category: "Motor Induktif AC",
    usagePattern: "Sangat Sering (Siang & Malam)",
    nominalWatt: 42.0,
    nominalVA: 44.0,
    nominalVAR: 13.0,
    expectedPf: 0.95,
    color: "#06b6d4",
    icon: "🌪️",
    description: "Beban motor induktif steady-state. Aktif berjam-jam secara terus menerus terutama di sore & malam hari."
  },
  {
    id: "charger_laptop",
    name: "Charger Laptop",
    category: "Switched-Mode Power Supply (SMPS)",
    usagePattern: "Jam Produktif / Belajar",
    nominalWatt: 52.0,
    nominalVA: 56.5,
    nominalVAR: 22.0,
    expectedPf: 0.92,
    color: "#6366f1",
    icon: "💻",
    description: "Adaptor SMPS 45W - 65W saat pengisian daya baterai dan sesi komputasi aktif."
  },
  {
    id: "charger_hp",
    name: "Charger HP",
    category: "USB-PD Fast Charge",
    usagePattern: "Intermiten / Pulsa Pengisian",
    nominalWatt: 22.0,
    nominalVA: 24.0,
    nominalVAR: 9.5,
    expectedPf: 0.91,
    color: "#f59e0b",
    icon: "📱",
    description: "Pengisian cepat smartphone dengan kurva stepped power (15W - 30W), menurun saat mendekati 100%."
  },
  {
    id: "pompa_galon_standby",
    name: "Charger Pompa Galon & Standby",
    category: "Beban Parasitik / Standby Base",
    usagePattern: "24 Jam Kontinu (Always-on)",
    nominalWatt: 3.5,
    nominalVA: 9.5,
    nominalVAR: 8.8,
    expectedPf: 0.37,
    color: "#10b981",
    icon: "🚰",
    description: "Daya siaga adaptor, modul pompa dispenser elektrik galon, serta kerugian transformator."
  },
  {
    id: "setrika",
    name: "Setrika Listrik",
    category: "Elemen Pemanas Resistif Murni",
    usagePattern: "Sangat Jarang (Idle)",
    nominalWatt: 350.0,
    nominalVA: 350.0,
    nominalVAR: 2.0,
    expectedPf: 1.00,
    color: "#ef4444",
    icon: "👔",
    description: "Beban resistif berdaya tinggi (300W - 450W). Terdeteksi standby jika tidak melampaui ambang batas daya."
  }
];

