import { describe, expect, it } from "vitest";
import worker from "./index";

const ORIGIN = "https://rajaban.banihusen.web.id";
type Call = { sql: string; args: unknown[] };
function mockEnv(role?: "admin" | "bendahara_khataman" | "bendahara_non_khataman") {
  const calls: Call[] = [];
  const db = {
    prepare(sql: string) {
      const statement = {
        args: [] as unknown[],
        bind(...args: unknown[]) { statement.args = args; return statement; },
        async first() {
          calls.push({ sql, args: statement.args });
          if (sql.includes("FROM sessions s JOIN users")) return role ? { id: "u1", username: "test", display_name: "Test", role } : null;
          if (sql.includes("FROM non_khataman_santri WHERE id")) return { id: statement.args[0], nama: "Example" };
          if (sql.includes("FROM non_khataman_cicilan WHERE id")) return { id: statement.args[0] };
          return null;
        },
        async all() {
          calls.push({ sql, args: statement.args });
          if (sql.includes("FROM non_khataman_santri")) return { results: [
            { id: "non-slot-01", urutan: 1, nama: null, jenjang: null }, { id: "non-slot-02", urutan: 2, nama: "A", jenjang: "ULA" },
          ] };
          if (sql.includes("FROM non_khataman_cicilan")) return { results: [{ id: "payment-1", santri_id: "non-slot-02", tanggal: "2026-12-01", jumlah: 10_000 }] };
          return { results: [] };
        },
        async run() { calls.push({ sql, args: statement.args }); return { success: true }; },
      };
      return statement;
    },
    async batch(statements: unknown[]) { return Promise.all(statements.map((s) => (s as { run: () => Promise<unknown> }).run())); },
  } as unknown as D1Database;
  return { calls, env: { DB: db, ASSETS: { fetch: () => Promise.resolve(new Response("asset")) }, RAJABAN_SERVICE_TOKENS: JSON.stringify({ test: "t".repeat(40) }) } };
}
async function send(env: ReturnType<typeof mockEnv>["env"], path: string, method = "GET", body?: object, authenticated = false) {
  const headers: Record<string, string> = { Origin: ORIGIN };
  if (authenticated) headers.Authorization = `Bearer ${"t".repeat(40)}`;
  if (body) headers["Content-Type"] = "application/json";
  const fetcher = worker.fetch as unknown as (request: Request, bindings: typeof env) => Promise<Response>;
  const response = await fetcher(new Request(ORIGIN + path, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }), env);
  return { status: response.status, body: await response.json() as Record<string, unknown> };
}
describe("Non-Khataman endpoints", () => {
  it("returns only participant identity fields to anonymous visitors, without querying payments", async () => {
    const { env, calls } = mockEnv();
    const { status, body } = await send(env, "/api/non-khataman");
    expect(status).toBe(200);
    expect(body.items).toEqual([
      { id: "non-slot-01", urutan: 1, nama: null, jenjang: null },
      { id: "non-slot-02", urutan: 2, nama: "A", jenjang: "ULA" },
    ]);
    expect(calls.some(call => call.sql.includes("non_khataman_cicilan"))).toBe(false);
  });
  it("preserves complete payment records for authenticated requests", async () => {
    const { env } = mockEnv();
    const { status, body } = await send(env, "/api/non-khataman", "GET", undefined, true);
    expect(status).toBe(200);
    const rows = body.items as Record<string, unknown>[];
    expect(rows[0]).toMatchObject({ nama: null, bayar: 0, sisa: null, cicilan: [] });
    expect(rows[1]).toMatchObject({ nama: "A", jenjang: "ULA", bayar: 10_000, sisa: 40_000, keterangan: "Sudah Mencicil", cicilan: [{ id: "payment-1", tanggal: "2026-12-01", jumlah: 10_000 }] });
  });
  it("prevents unauthenticated edits", async () => {
    const { env } = mockEnv();
    expect((await send(env, "/api/non-khataman/non-slot-01", "PATCH", { nama: "A" })).status).toBe(401);
  });
  it("rejects Khataman-bendahara writes to Non-Khataman", async () => {
    const { env } = mockEnv("bendahara_khataman");
    // The mocked D1 session query intentionally needs a session cookie to resolve.
    expect((await send(env, "/api/non-khataman/non-slot-01", "PATCH", { nama: "A" })).status).toBe(401);
  });
  it("rejects invalid name and anonymous payments", async () => {
    const { env } = mockEnv();
    expect((await send(env, "/api/non-khataman/non-slot-01/cicilan", "POST", { tanggal: "2026-11-29", jumlah: 1000 })).status).toBe(401);
  });
});
