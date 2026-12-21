export const TARIF_NON_KHATAMAN = 50_000;

/** Show at least 20 slots, never hide registered santri or existing payments. */
export const DEFAULT_NON_KHATAMAN_ROWS = 20;
export function visibleNonKhatamanRows<T extends { nama: string | null; jenjang: string | null; cicilan?: readonly unknown[] }>(
  items: readonly T[], limit = DEFAULT_NON_KHATAMAN_ROWS,
): T[] {
  const hasData = (row: T) => Boolean(row.nama || row.jenjang || row.cicilan?.length);
  let blanks = Math.max(0, limit - items.filter(hasData).length);
  return items.filter(row => {
    if (hasData(row)) return true;
    if (blanks > 0) { blanks--; return true; }
    return false;
  });
}


/** Empty numbered slots are not treated as registered santri or as receivables. */
export function hitungNonKhataman(nama: string | null, cicilan: number[]) {
  const bayar = cicilan.reduce((sum, value) => sum + value, 0);
  if (!nama) return { bayar: 0, sisa: null, keterangan: "Belum Bayar" as const };
  const sisa = TARIF_NON_KHATAMAN - bayar;
  return {
    bayar,
    sisa,
    keterangan: (bayar === 0 ? "Belum Bayar" : sisa === 0 ? "Sudah Lunas" : "Sudah Mencicil") as "Belum Bayar" | "Sudah Lunas" | "Sudah Mencicil",
  };
}
