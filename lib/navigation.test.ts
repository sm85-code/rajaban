import { describe,it,expect } from "vitest";
import { normalizeRajabanPath } from "./navigation";
describe("Rajaban navigation",()=> {
 it.each([["/","/"],["/anggaran-realisasi/","/anggaran-realisasi"],["/anggaran-realisasi","/anggaran-realisasi"],["/menu-2/","/anggaran-realisasi"],["/pengguna/","/pengguna"],["/masuk/","/masuk"],["/unknown/","/unknown"]])("normalizes %s to %s",(path,expected)=>expect(normalizeRajabanPath(path)).toBe(expected));
});
