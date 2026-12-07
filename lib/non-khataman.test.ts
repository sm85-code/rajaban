import { describe, expect, it } from "vitest";
import { hitungNonKhataman, TARIF_NON_KHATAMAN, visibleNonKhatamanRows, DEFAULT_NON_KHATAMAN_ROWS } from "./non-khataman";

describe("Non-Khataman default rows", () => {
  const slots = Array.from({ length: 54 }, (_, i) => ({
    urutan: i + 1, nama: i < 9 ? "Santri " + (i + 1) : null,
    jenjang: i < 9 ? "ULA" : null, cicilan: [] as number[],
  }));
  it("shows exactly 20 slots by default without changing the source", () => {
    expect(DEFAULT_NON_KHATAMAN_ROWS).toBe(20);
    expect(visibleNonKhatamanRows(slots).map(row => row.urutan)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(slots).toHaveLength(54);
  });
  it("reveals an extra existing blank slot on demand", () => {
    expect(visibleNonKhatamanRows(slots, 21).at(-1)?.urutan).toBe(21);
    expect(visibleNonKhatamanRows(slots, 21)).toHaveLength(21);
  });
  it("preserves filled rows, even beyond row 20, and payments", () => {
    const rows = slots.map(row => row.urutan === 54 ? { ...row, nama: "Extra" } : row.urutan === 53 ? { ...row, cicilan: [1000] } : row);
    const result = visibleNonKhatamanRows(rows);
    expect(result).toHaveLength(20);
    expect(result.map(row => row.urutan)).toContain(54);
    expect(result.map(row => row.urutan)).toContain(53);
  });
  it("never hides registered santri when more than 20 are registered", () => {
    const rows = slots.map(row => ({ ...row, nama: "Santri" }));
    expect(visibleNonKhatamanRows(rows)).toHaveLength(54);
  });
});

describe("non-khataman iuran", () => {
  it("uses a fixed Rp50.000 tariff", () => expect(TARIF_NON_KHATAMAN).toBe(50_000));
  it("does not count empty slots as receivables", () => expect(hitungNonKhataman(null, [])).toEqual({ bayar: 0, sisa: null, keterangan: "Belum Bayar" }));
  it("calculates unpaid, partial, and fully paid amounts", () => {
    expect(hitungNonKhataman("A", [])).toEqual({ bayar: 0, sisa: 50_000, keterangan: "Belum Bayar" });
    expect(hitungNonKhataman("A", [10_000, 15_000])).toEqual({ bayar: 25_000, sisa: 25_000, keterangan: "Sudah Mencicil" });
    expect(hitungNonKhataman("A", [50_000])).toEqual({ bayar: 50_000, sisa: 0, keterangan: "Sudah Lunas" });
  });
});
