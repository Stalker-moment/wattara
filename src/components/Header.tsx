"use client";

import React from "react";
import { Zap, Activity, BookOpen, Database } from "lucide-react";

interface HeaderProps {
  activeTab: "realtime" | "history" | "theory" | "raw";
  setActiveTab: (tab: "realtime" | "history" | "theory" | "raw") => void;
  isOnline?: boolean;
}

export default function Header({ activeTab, setActiveTab, isOnline = true }: HeaderProps) {
  return (
    <header className="border-b border-white/5 bg-[#080b11]/85 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-cyan-400 to-emerald-400 p-[1px] flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <div className="w-full h-full bg-[#090d16] rounded-xl flex items-center justify-center">
              <span className="text-xs font-black text-white">PL</span>
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-sm font-bold tracking-tight text-white flex items-center gap-2">
                Power-ALIN <span className="text-indigo-400 font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">KOS NILM</span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Disagregasi Beban Listrik Ruang Kos via Non-Negative Matrix Factorization
            </p>
          </div>
        </div>

        {/* Navigation Tabs (Gradient Academy Style) */}
        <nav className="flex items-center bg-white/[0.04] p-1 rounded-full border border-white/10 text-xs font-medium">
          <button
            onClick={() => setActiveTab("realtime")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all duration-200 ${
              activeTab === "realtime"
                ? "text-white bg-indigo-600 shadow-md font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Realtime</span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all duration-200 ${
              activeTab === "history"
                ? "text-white bg-indigo-600 shadow-md font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Riwayat & ALIN</span>
          </button>

          <button
            onClick={() => setActiveTab("theory")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all duration-200 ${
              activeTab === "theory"
                ? "text-white bg-indigo-600 shadow-md font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Teori KaTeX</span>
          </button>

          <button
            onClick={() => setActiveTab("raw")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-all duration-200 ${
              activeTab === "raw"
                ? "text-white bg-indigo-600 shadow-md font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Raw Data</span>
          </button>
        </nav>

        {/* Device Status */}
        <div className="hidden lg:flex items-center space-x-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 font-mono">
            <span className={`w-2 h-2 rounded-full ${isOnline ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`}></span>
            Device: Kos (35e824b5)
          </span>
        </div>

      </div>
    </header>
  );
}

