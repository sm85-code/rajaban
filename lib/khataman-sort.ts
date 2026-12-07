import type { Santri } from "./types";

export type KhatamanSortKey = "nama" | "jenisKelamin" | "namaOrangTua" | "tingkat" | "bayar" | "sisa" | "keterangan";
export type KhatamanSort = { key: KhatamanSortKey | null; desc: boolean };

/** Default: preserve the database order returned by the API. */
export function sortSantriKhataman(items: Santri[], sort: KhatamanSort): Santri[] {
  const copy = [...items];
  const key = sort.key;
  if (!key) return copy;
  const compareText = (a: string | null | undefined, b: string | null | undefined) =>
    (a ?? "").localeCompare(b ?? "", "id", { sensitivity: "base" });
  copy.sort((a, b) => {
    let comparison: number;
    if (key === "bayar" || key === "sisa") {
      const left = a[key] ?? Number.POSITIVE_INFINITY;
      const right = b[key] ?? Number.POSITIVE_INFINITY;
      comparison = left - right;
    } else {
      comparison = compareText(a[key], b[key]);
    }
    if (comparison !== 0) return sort.desc ? -comparison : comparison;
    return compareText(a.nama, b.nama) || compareText(a.tingkat, b.tingkat);
  });
  return copy;
}
