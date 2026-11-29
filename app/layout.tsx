import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/Shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rajaban — Bani Husen Pangandaran",
  description:
    "Catatan pembayaran iuran Peringatan Isra' Mi'raj Nabi Muhammad SAW, Haul Masyayikh, dan Khotmil Qur'an wal Kutub Pondok Pesantren Bani Husen Pangandaran.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
