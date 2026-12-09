import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";
import "./visual-refinement.css";
import "./table-compact.css";
import "./emerald-heritage.css";
import "./diniyah-parity.css";
import "./diniyah-design-match.css";
import "./rajaban-table-proportions.css";
import "./public-hero.css";
import "./silk-tokens.css";
import "./silk-rajaban.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  icons: {
    icon: { url: "/madrasah-bani-husen.png", type: "image/png" },
    apple: { url: "/madrasah-bani-husen.png", type: "image/png" },
  },
  title: "Rajaban — Madrasah Diniyah Bani Husen Pangandaran",
  description:
    "Catatan pembayaran iuran Peringatan Isra' Mi'raj Nabi Muhammad SAW, Haul Masyayikh, dan Khotmil Qur'an wal Kutub Madrasah Diniyah Bani Husen Pangandaran.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${sans.variable}`}>
      <body className={sans.className}>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
