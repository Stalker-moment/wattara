import type { Metadata } from "next";
import ModuleHeader from "@/components/ModuleHeader";
import HardwareViewer3D from "@/components/HardwareViewer3D";
import HardwareDocsSection from "@/components/HardwareDocsSection";
import LessonNav from "@/components/LessonNav";

export const metadata: Metadata = {
  title: "Perangkat Keras & 3D Inspector · Wattara",
  description:
    "Inspeksi model 3D interaktif Three.js dengan fitur Explode View, diagram jalur kabel, dan skematik rangkaian prototipe Wattara v2.",
};

export default function HardwarePage() {
  return (
    <div className="space-y-6">
      <ModuleHeader
        moduleNumber="05"
        title="Perangkat keras & inspektor 3D."
        description="Eksplorasi prototipe sensor Wattara v2 secara interaktif dalam 3D (orbit, explode view, klik komponen) beserta diagram jalur kabel dan skematik rangkaian."
      />
      <HardwareViewer3D />
      <HardwareDocsSection />
      <LessonNav current={5} />
    </div>
  );
}
