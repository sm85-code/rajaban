export type SumberDana = "KHATAMAN" | "NON KHATAMAN - ULA" | "NON KHATAMAN - WUSTHO";
export const SUMBER_DANA: SumberDana[] = ["KHATAMAN", "NON KHATAMAN - ULA", "NON KHATAMAN - WUSTHO"];
export type AnggaranRow = {
  urutan: number; uraian: string; anggaranQty: number; anggaranSatuan: string; anggaranHarga: number;
  realisasiQty: number; realisasiSatuan: string; realisasiHarga: number;
};
export type RekonsiliasiRow = { urutan: number; sumberDana: SumberDana | null; danaKeluar: number };
export function jumlah(qty: number, harga: number): number { return Math.round(qty * harga); }
export function ringkasanAnggaran(rows: AnggaranRow[]) {
  const anggaran = rows.reduce((sum, row) => sum + jumlah(row.anggaranQty, row.anggaranHarga), 0);
  const realisasi = rows.reduce((sum, row) => sum + jumlah(row.realisasiQty, row.realisasiHarga), 0);
  return { anggaran, realisasi, saldo: anggaran - realisasi };
}
export function ringkasanRekonsiliasi(rows: RekonsiliasiRow[], sumber: Record<SumberDana, number>) {
  const danaMasuk = rows.reduce((sum, r) => sum + (r.sumberDana ? sumber[r.sumberDana] : 0), 0);
  const danaKeluar = rows.reduce((sum, r) => sum + r.danaKeluar, 0);
  return { danaMasuk, danaKeluar, saldo: danaMasuk - danaKeluar };
}
export function validQty(v: unknown): v is number { return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1_000_000 && Math.round(v * 10000) === v * 10000; }
export function validMoney(v: unknown): v is number { return typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 1_000_000_000_000; }
