import React from "react";
import type { Metadata } from "next";
import ModuleHeader from "@/components/ModuleHeader";
import RawDataViewer from "@/components/RawDataViewer";
import LessonNav from "@/components/LessonNav";

export const metadata: Metadata = {
  title: "Inspeksi Data Mentah PZEM • Wattara",
  description: "Verifikasi data mentah telemetri sensor PZEM-004T kamar kos dan JSON API",
};

export default function RawDataPage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        moduleNumber="04"
        badgeText="Audit Telemetri"
        title="Inspeksi Data Mentah PZEM & API JSON"
        description="Verifikasi keaslian telemetri listrik dari sensor PZEM-004T di server API dan struktur payload JSON hasil estimasi dekomposisi ALIN untuk menjamin transparansi data akademik."
      />

      <RawDataViewer />

      <LessonNav current={4} />
    </div>
  );
}

