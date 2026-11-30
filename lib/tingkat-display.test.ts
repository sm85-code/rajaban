import { describe, expect, it } from "vitest";
import { parseTingkat, TINGKAT_OPTIONS } from "./validate";

describe("Khataman tingkat display", () => {
  it("prints dropdown labels in uppercase while keeping original values", () => {
    expect(TINGKAT_OPTIONS.map((value) => value.toLocaleUpperCase("id-ID")))
      .toEqual(["JUZ 'AMMA", "BIN-NAZHRI"]);
    for (const value of TINGKAT_OPTIONS) {
      expect(parseTingkat(value)).toBe(value);
    }
  });
});
