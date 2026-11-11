"use client";
import { LoaderCircle } from "lucide-react";
export default function ComputationProgressModal({
  isOpen,
  timeframeLabel,
}: {
  isOpen: boolean;
  timeframeLabel: string;
}) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-5"
      role="status"
      aria-live="polite"
    >
      <div className="panel max-w-sm">
        <LoaderCircle size={24} className="animate-spin" />
        <h2>Memuat data sensor</h2>
        <p className="mt-3 text-sm text-slate-400">
          {timeframeLabel}. Menunggu respons API dan hasil penguraian beban.
        </p>
      </div>
    </div>
  );
}
