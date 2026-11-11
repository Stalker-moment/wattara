import RealtimeMonitor from "@/components/RealtimeMonitor";
import ModuleHeader from "@/components/ModuleHeader";
export default function RealtimePage() {
  return (
    <>
      <ModuleHeader
        moduleNumber="01"
        title="Listrik yang sedang dipakai."
        description="Satu sensor, lima perangkat. Ikuti jejak dayanya, periksa estimasinya, dan kalibrasikan beban kosmu."
      />
      <RealtimeMonitor />
    </>
  );
}
