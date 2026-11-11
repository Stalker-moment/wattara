"use client";
import { useEffect, useSyncExternalStore } from "react";
export type ThemeMode = "dark" | "light" | "system";
const key = "power_alin_theme_mode";
let fallback: ThemeMode = "dark";
function snapshot() {
  let mode = fallback;
  try {
    const stored = localStorage.getItem(key);
    if (stored === "dark" || stored === "light" || stored === "system")
      mode = stored;
  } catch {}
  return `${mode}|${window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"}`;
}
function subscribe(callback: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  window.addEventListener("storage", callback);
  window.addEventListener("alin-theme", callback);
  media.addEventListener("change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("alin-theme", callback);
    media.removeEventListener("change", callback);
  };
}
export function useTheme() {
  const value = useSyncExternalStore(subscribe, snapshot, () => "dark|dark");
  const [mode, system] = value.split("|") as [ThemeMode, "dark" | "light"];
  const resolved = mode === "system" ? system : mode;
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.documentElement.dataset.theme = resolved;
  }, [resolved]);
  function setTheme(next: ThemeMode) {
    fallback = next;
    try {
      localStorage.setItem(key, next);
    } catch {}
    window.dispatchEvent(new Event("alin-theme"));
  }
  return { mode, resolved, setTheme };
}
export function useChartTheme() {
  const { resolved } = useTheme();
  return resolved === "dark"
    ? {
        accent: "#bba2f5",
        fill: "rgba(187,162,245,.09)",
        text: "#93909f",
        grid: "#29272f",
        surface: "#171719",
        primary: "#f5f5f7",
      }
    : {
        accent: "#7040c9",
        fill: "rgba(112,64,201,.07)",
        text: "#74747f",
        grid: "#e9e6ef",
        surface: "#ffffff",
        primary: "#17171c",
      };
}
