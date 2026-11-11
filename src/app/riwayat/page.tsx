import React from "react";
import type { Metadata } from "next";
import ModuleHeader from "@/components/ModuleHeader";
import HistoryDisaggregation from "@/components/HistoryDisaggregation";
import LessonNav from "@/components/LessonNav";

export const metadata: Metadata = {
  title: "Riwayat & analisis NMF • Wattara",
  description:
    "Dekomposisi beban listrik kamar kos via Non-Negative Matrix Factorization (NMF) multi-granularity",
};

export default function RiwayatPage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        moduleNumber="02"
        badgeText="Faktorisasi NMF"
        title="Riwayat pemakaian listrik."
        description="Telusuri energi, biaya, dan pola pemakaian dari menit hingga tahun. Buka rincian interval untuk melihat estimasi perangkat dari data per menit."
      />

      <HistoryDisaggregation />

      <LessonNav current={2} />
    </div>
  );
}
