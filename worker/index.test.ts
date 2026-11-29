import { describe, expect, it } from "vitest";
import worker from "./index";

const ORIGIN = "https://rajaban.banihusen.web.id";

const env = {
  DB: {} as D1Database,
  ASSETS: { fetch: () => Promise.resolve(new Response("asset")) },
};

const ctx = {
  waitUntil() {},
  passThroughOnException() {},
  props: {},
} as unknown as ExecutionContext;

async function request(path: string, method: string, body?: Record<string, unknown>) {
  const init: RequestInit = {
    method,
    headers: {
      Origin: ORIGIN,
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
  };
  if (body) init.body = JSON.stringify(body);
  const response = await worker.fetch(new Request(`${ORIGIN}${path}`, init), env, ctx);
  return { status: response.status, body: (await response.json()) as { error?: string } };
}

const santriBody = { nama: "Laila Wulandari", jenisKelamin: "P", tingkat: "Juz 'Amma" };
const cicilanBody = { tanggal: "2026-11-29", jumlah: 100_000 };
const uuid = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

describe("santri mutation routes", () => {
  it("returns 401, not 404, for an unauthenticated edit of a seed santri id", async () => {
    const result = await request("/api/santri/seed-12", "PATCH", santriBody);
    expect(result).toEqual({ status: 401, body: { error: "Masuk terlebih dahulu." } });
  });

  it("accepts a trailing slash on a seed santri edit route", async () => {
    const result = await request("/api/santri/seed-12/", "PATCH", santriBody);
    expect(result.status).toBe(401);
    expect(result.body.error).toBe("Masuk terlebih dahulu.");
  });

  it("returns 401, not 404, for an unauthenticated delete of a seed santri id", async () => {
    const result = await request("/api/santri/seed-12", "DELETE");
    expect(result).toEqual({ status: 401, body: { error: "Masuk terlebih dahulu." } });
  });

  it("returns 401, not 404, when adding a cicilan to a seed santri id", async () => {
    const result = await request("/api/santri/seed-12/cicilan", "POST", cicilanBody);
    expect(result).toEqual({ status: 401, body: { error: "Masuk terlebih dahulu." } });
  });

  it("still accepts UUID santri ids on the edit route", async () => {
    const result = await request(`/api/santri/${uuid}`, "PATCH", santriBody);
    expect(result.status).toBe(401);
    expect(result.body.error).toBe("Masuk terlebih dahulu.");
  });

  it("returns 401 for an unauthenticated add-santri request", async () => {
    const result = await request("/api/santri", "POST", santriBody);
    expect(result).toEqual({ status: 401, body: { error: "Masuk terlebih dahulu." } });
  });

  it("still returns 404 for an unknown santri path", async () => {
    const result = await request("/api/santri/not/a/valid/id", "PATCH", santriBody);
    expect(result).toEqual({ status: 404, body: { error: "Tidak ditemukan." } });
  });
});
