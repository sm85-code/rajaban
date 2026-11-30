"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function AnggaranLegacyPage() {
  const router = useRouter();
  useEffect(() => { router.replace("/anggaran-realisasi/"); }, [router]);
  return <div className="page"><p>Mengarahkan ke Anggaran &amp; Realisasi...</p></div>;
}
