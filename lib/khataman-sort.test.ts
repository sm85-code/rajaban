import { describe, expect, it } from "vitest";
import { sortSantriKhataman } from "./khataman-sort";
import type { Santri } from "./types";

const make = (id: string, nama: string, tingkat: Santri["tingkat"]): Santri => ({
  id, nama, tingkat, jenisKelamin: null, namaOrangTua: null, bayar: 0, sisa: null,
  keterangan: "Belum Bayar", cicilan: [],
});

describe("Khataman default sort", () => {
  const input = [
    make("1", "ZAIN", "Juz 'Amma"),
    make("2", "ALI", "Juz 'Amma"),
    make("3", "ali", "Bin-Nazhri"),
    make("4", "BUDI", null),
  ];
  it("orders by name A–Z and tingkat as tie-breaker", () => {
    expect(sortSantriKhataman(input, { key: "nama", desc: false }).map((row) => row.id))
      .toEqual(["3", "2", "4", "1"]);
    expect(input.map((row) => row.id)).toEqual(["1", "2", "3", "4"]);
  });
  it("supports descending name and sorting by tingkat", () => {
    expect(sortSantriKhataman(input, { key: "nama", desc: true }).map((row) => row.id))
      .toEqual(["1", "4", "3", "2"]);
    expect(sortSantriKhataman(input, { key: "tingkat", desc: false }).map((row) => row.id))
      .toEqual(["4", "3", "2", "1"]);
  });
  it("keeps an alphabetical default even without an active sort field", () => {
    expect(sortSantriKhataman(input, { key: null, desc: false }).map((row) => row.id))
      .toEqual(["4", "3", "2", "1"]);
  });
});
