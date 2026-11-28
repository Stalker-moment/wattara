"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import LanguageSwitcher from "./LanguageSwitcher";
const links = [
  ["/", "Pengantar"],
  ["/realtime", "Monitor"],
  ["/riwayat", "Riwayat"],
  ["/teori", "Metode"],
  ["/raw-data", "Data sensor"],
  ["/hardware", "Perangkat"],
];
export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header
      className="site-header"
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <div className="nav-inner">
        <Link
          href="/"
          className="wordmark"
          aria-label="Wattara — pengantar"
          onClick={() => setOpen(false)}
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
          >
            <rect width="36" height="36" rx="10" fill="var(--accent-bg)" />
            <path
              d="M8 11L12 26L18 15L24 26L28 11"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>
            Watt<span className="wordmark-light">ara</span>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Navigasi utama">
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="nav-tools">
          <LanguageSwitcher />
          <ThemeToggle />
          <Link className="btn-primary nav-start" href="/realtime">
            Buka monitor
          </Link>
          <button
            className="icon-button mobile-menu-button"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>
      {open && (
        <nav
          id="mobile-navigation"
          className="mobile-nav"
          aria-label="Navigasi seluler"
        >
          {links.map(([href, label], i) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="mono muted">0{i + 1}</span>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
