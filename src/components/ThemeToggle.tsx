"use client";
import { Moon, Sun, Monitor } from "lucide-react";
import { useTheme, type ThemeMode } from "@/lib/theme";
import CustomSelect from "./inputs/CustomSelect";
export default function ThemeToggle() {
  const { mode, setTheme } = useTheme();
  return (
    <div className="theme-picker">
      <CustomSelect
        ariaLabel="Tema tampilan"
        compact
        value={mode}
        onChange={(value) => setTheme(value as ThemeMode)}
        options={[
          { value: "dark", label: "Gelap", icon: <Moon size={14} /> },
          { value: "light", label: "Terang", icon: <Sun size={14} /> },
          { value: "system", label: "Sistem", icon: <Monitor size={14} /> },
        ]}
      />
    </div>
  );
}
