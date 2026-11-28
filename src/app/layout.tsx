import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTranslator from "@/components/PageTranslator";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  applicationName: "Wattara",
  icons: { icon: "/wattara.svg", apple: "/wattara.svg" },
  title: "Wattara • Disagregasi Beban Listrik (NILM NMF)",
  description:
    "Platform Disagregasi Beban Listrik Non-Intrusif (NILM) berbasis Non-Negative Matrix Factorization (NMF) pada Sensor PZEM-004T Kamar Kos",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=localStorage.getItem('power_alin_theme_mode');var d=!m||m==='dark'||(m==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className="min-h-screen flex flex-col antialiased"
        style={{ fontFamily: "var(--font-sans)" }}
      >
        <a href="#main-content" className="skip-link">
          Langsung ke konten
        </a>
        <PageTranslator />
        <Navbar />
        <main id="main-content" className="page-shell flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
