"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { hitungNonKhataman, DEFAULT_NON_KHATAMAN_ROWS, visibleNonKhatamanRows } from "@/lib/non-khataman";
import type { Cicilan } from "@/lib/types";
import { formatNominalInput, formatRupiah, formatTanggal } from "@/lib/uang";
import { parseJumlah, parseTanggal, uppercaseNama } from "@/lib/validate";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { useAuth, useConfirm, useToast } from "./Providers";

type NonSantri = {
  id: string;
  urutan: number;
  nama: string | null;
  jenjang: "ULA" | "WUSTHO" | null;
  bayar: number;
  sisa: number | null;
  keterangan: "Belum Bayar" | "Sudah Mencicil" | "Sudah Lunas";
  cicilan: Cicilan[];
};
type NonRow = Pick<NonSantri, "id" | "urutan" | "nama" | "jenjang"> & Partial<Pick<NonSantri, "bayar" | "sisa" | "keterangan" | "cicilan">>;
function hasPayments(row: NonRow): row is NonSantri { return Array.isArray(row.cicilan); }
type SortKey = "nama" | "jenjang" | "bayar" | "sisa" | "keterangan";

export function NonKhatamanBoard() {
  const { user, loading: authLoading } = useAuth();
  const showPayments = Boolean(user);
  const notify = useToast();
  const confirm = useConfirm();
  const canEdit = user?.role === "admin" || user?.role === "bendahara_non_khataman";
  const [items, setItems] = useState<NonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState(DEFAULT_NON_KHATAMAN_ROWS);
  const [addingRow, setAddingRow] = useState(false);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<{ key: SortKey | null; desc: boolean }>({ key: null, desc: false });
  const [editRow, setEditRow] = useState<NonSantri | null>(null);
  const [cicilanRow, setCicilanRow] = useState<NonSantri | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await api<{ items: NonRow[] }>("/api/non-khataman");
      setItems(data.items);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Gagal memuat data Non-Khataman.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setSort(old => !user && old.key && old.key !== "nama" && old.key !== "jenjang" ? { key: null, desc: false } : old);
    if (!user) { setEditRow(null); setCicilanRow(null); }
    if (!authLoading) void load();
  }, [load, authLoading, user]);

  const rows = useMemo(() => {
    const copy = visibleNonKhatamanRows(items, visibleLimit);
    if (sort.key && (showPayments || sort.key === "nama" || sort.key === "jenjang")) {
      const key = sort.key;
      const multiplier = sort.desc ? -1 : 1;
      copy.sort((a, b) => {
        if (key === "bayar" || key === "sisa") return ((a[key] ?? Infinity) - (b[key] ?? Infinity)) * multiplier;
        return (a[key] ?? "").localeCompare(b[key] ?? "", "id") * multiplier;
      });
    }
    return copy;
  }, [items, sort, visibleLimit, showPayments]);
  const registered = items.filter(hasPayments).filter((row) => Boolean(row.nama));
  const totalBayar = registered.reduce((sum, row) => sum + row.bayar, 0);
  const totalSisa = registered.reduce((sum, row) => sum + (row.sisa ?? 0), 0);
  function toggleSort(key: SortKey) {
    setSort((old) => ({ key, desc: old.key === key ? !old.desc : false }));
  }
  async function saveNama(row: NonSantri, nama: string, jenjang: NonSantri["jenjang"]) {
    await api(`/api/non-khataman/${row.id}`, { method: "PATCH", body: JSON.stringify({ nama, jenjang }) });
    setEditRow(null);
    notify("Data santri berhasil disimpan");
    await load();
  }
  async function clearNama(row: NonSantri) {
    const ok = await confirm({
      title: "Kosongkan baris?",
      description: `Kosongkan baris nomor ${row.urutan} (${row.nama})? Seluruh cicilannya juga akan dihapus.`,
      confirmLabel: "Kosongkan",
      destructive: true,
    });
    if (!ok) return;
    try {
      await api(`/api/non-khataman/${row.id}`, { method: "DELETE" });
      notify("Baris dikosongkan");
      await load();
    } catch (caught) { notify(caught instanceof Error ? caught.message : "Gagal mengosongkan."); }
  }
  async function addRow() {
    if (addingRow || loading) return;
    // Reuse an existing empty numbered slot before allocating a new database row.
    if (rows.length < items.length) {
      setVisibleLimit(old => Math.max(old, rows.length) + 1);
      notify("Baris baru ditambahkan");
      return;
    }
    setAddingRow(true);
    try {
      await api("/api/non-khataman", { method: "POST" });
      setVisibleLimit(old => Math.max(old, items.length) + 1);
      notify("Baris baru ditambahkan");
      await load();
    } catch (caught) { notify(caught instanceof Error ? caught.message : "Gagal menambah baris."); }
    finally { setAddingRow(false); }
  }

  return (
    <>
      {canEdit ? <div className="table-toolbar"><button className="btn sm" type="button" disabled={loading || addingRow || Boolean(error)} onClick={() => void addRow()}><Icon name="plus" />Tambah Baris</button></div> : null}
      {error ? <div className="alert" role="alert"><p>{error}</p><button type="button" className="btn outline sm" onClick={() => void load()}><Icon name="refresh" />Muat ulang</button></div> : null}
      {loading ? <p>Memuat data...</p> : (
        <>
          <div className="card">
            <div className="table-shell" role="region" aria-label={showPayments ? "Catatan pembayaran Non-Khataman" : "Data santri Non-Khataman"} tabIndex={0}>
              <table className={`data non-khataman-ledger${showPayments ? "" : " is-public-ledger"}`}>
                <caption className="sr-only">{showPayments ? "Catatan pembayaran iuran santri Non-Khataman" : "Data santri Non-Khataman"}</caption>
                <thead>
                  <tr>
                    <th className="sticky-no">No.</th>
                    <th className="sticky-nama" aria-sort={sort.key === "nama" ? sort.desc ? "descending" : "ascending" : "none"}>
                      <button className="sort-btn" type="button" onClick={() => toggleSort("nama")}>Nama ↕</button>
                    </th>
                    <th aria-sort={sort.key === "jenjang" ? sort.desc ? "descending" : "ascending" : "none"}>
                      <button className="sort-btn" type="button" onClick={() => toggleSort("jenjang")}>Jenjang ↕</button>
                    </th>
                    {showPayments ? (["bayar", "sisa", "keterangan"] as const).map((key) => (
                      <th key={key} className={key === "keterangan" ? "" : "num"} aria-sort={sort.key === key ? sort.desc ? "descending" : "ascending" : "none"}>
                        <button className="sort-btn" type="button" onClick={() => toggleSort(key)}>
                          {key === "bayar" ? "Bayar" : key === "sisa" ? "Sisa" : "Keterangan"} ↕
                        </button>
                      </th>
                    )) : null}
                    {canEdit ? <th>Aksi</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="sticky-no num">{row.urutan}</td>
                      <td className="sticky-nama nama">{row.nama ? uppercaseNama(row.nama) : "—"}</td>
                      <td>{row.jenjang ?? "—"}</td>
                      {showPayments ? hasPayments(row) ? <>
                      <td className="num">{canEdit && row.nama ? (
                        <button type="button" className="pay-btn" aria-label={`Input cicilan ${row.nama}`} onClick={() => setCicilanRow(row)}>
                          <Icon name="coin" />{formatRupiah(row.bayar)}
                        </button>
                      ) : row.nama ? formatRupiah(row.bayar) : "—"}</td>
                      <td className="num">{row.sisa == null ? "—" : formatRupiah(row.sisa)}</td>
                      <td>{row.nama ? <span className={row.keterangan === "Sudah Lunas" ? "badge badge-lunas" : row.keterangan === "Sudah Mencicil" ? "badge badge-cicil" : "badge badge-belum"}>{row.keterangan}</span> : "—"}</td>
                      </> : <><td /><td /><td /></> : null}
                      {canEdit && hasPayments(row) ? <td><div className="actions">
                        <button type="button" className="icon-btn" title="Isi / ubah nama" aria-label={`Ubah baris ${row.urutan}`} onClick={() => setEditRow(row)}><Icon name="pencil" /></button>
                        <button type="button" disabled={!row.nama} className="icon-btn danger" title="Kosongkan baris" aria-label={`Kosongkan baris ${row.urutan}`} onClick={() => void clearNama(row)}><Icon name="trash" /></button>
                      </div></td> : canEdit ? <td /> : null}
                    </tr>
                  ))}
                </tbody>
                {showPayments ? <tfoot><tr>
                  <td className="sticky-no" />
                  <td className="sticky-nama">TOTAL</td>
                  <td />
                  <td className="num">{formatRupiah(totalBayar)}</td>
                  <td className="num">{formatRupiah(totalSisa)}</td>
                  <td />
                  {canEdit ? <td /> : null}
                </tr></tfoot> : null}
              </table>
            </div>
          </div>
        </>
      )}
      {canEdit && editRow ? <NamaDialog row={editRow} onClose={() => setEditRow(null)} onSave={saveNama} /> : null}
      {canEdit && cicilanRow ? <NonCicilanDialog row={cicilanRow} onClose={() => setCicilanRow(null)} onSaved={async (message) => { setCicilanRow(null); notify(message); void load(); }} /> : null}
    </>
  );
}

function NamaDialog({ row, onClose, onSave }: { row: NonSantri; onClose: () => void; onSave: (row: NonSantri, nama: string, jenjang: NonSantri["jenjang"]) => Promise<void> }) {
  const [nama, setNama] = useState(row.nama ?? "");
  const [jenjang, setJenjang] = useState<NonSantri["jenjang"]>(row.jenjang ?? null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!nama.trim() || saving) return;
    setSaving(true);
    try { await onSave(row, nama.trim(), jenjang); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Gagal menyimpan."); setSaving(false); }
  }
  return <Dialog title={`Nama Santri — Baris ${row.urutan}`} onClose={onClose}>
    <form className="form-grid" onSubmit={(event) => void submit(event)}>
      {error ? <p className="alert" role="alert">{error}</p> : null}
      <label htmlFor="nama-non-khataman">Nama Santri
        <input id="nama-non-khataman" autoFocus maxLength={120} required value={nama} onChange={(event) => setNama(uppercaseNama(event.target.value))} />
      </label>
      <label htmlFor="jenjang-non-khataman">Jenjang
        <select id="jenjang-non-khataman" value={jenjang ?? ""} onChange={(event) => setJenjang((event.target.value || null) as NonSantri["jenjang"])} disabled={saving}>
          <option value="">— pilih jenjang —</option>
          <option value="ULA">ULA</option>
          <option value="WUSTHO">WUSTHO</option>
        </select>
      </label>
      <div className="dialog-actions">
        <button type="button" className="btn outline" disabled={saving} onClick={onClose}>Batal</button>
        <button className="btn" type="submit" disabled={saving || !nama.trim()}><Icon name="check" />{saving ? "Menyimpan..." : "Simpan"}</button>
      </div>
    </form>
  </Dialog>;
}

function NonCicilanDialog({ row, onClose, onSaved }: { row: NonSantri; onClose: () => void; onSaved: (message: string) => Promise<void> }) {
  const confirm = useConfirm();
  const [selected, setSelected] = useState<string | null>(null);
  const [tanggal, setTanggal] = useState(localToday());
  const [jumlah, setJumlah] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const hasil = hitungNonKhataman(row.nama, row.cicilan.map((item) => item.jumlah));
  function reset() { setSelected(null); setTanggal(localToday()); setJumlah(""); }
  function selectPayment(item: Cicilan) {
    setSelected(item.id); setTanggal(item.tanggal); setJumlah(formatNominalInput(String(item.jumlah)));
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    const date = parseTanggal(tanggal);
    const amount = parseJumlah(jumlah);
    if (!date || amount == null) { setError("Tanggal atau jumlah setoran tidak valid."); return; }
    setSaving(true); setError("");
    try {
      await api(selected ? `/api/non-khataman/cicilan/${selected}` : `/api/non-khataman/${row.id}/cicilan`, {
        method: selected ? "PATCH" : "POST", body: JSON.stringify({ tanggal: date, jumlah: amount }),
      });
      await onSaved("Cicilan berhasil disimpan");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Gagal menyimpan."); }
    finally { setSaving(false); }
  }
  async function remove() {
    if (!selected || saving) return;
    const payment = row.cicilan.find((entry) => entry.id === selected);
    const ok = await confirm({ title: "Hapus cicilan?", description: payment ? `${row.nama} — ${formatTanggal(payment.tanggal)} — ${formatRupiah(payment.jumlah)}` : "Hapus cicilan?", confirmLabel: "Hapus", destructive: true });
    if (!ok) return;
    setSaving(true); setError("");
    try {
      await api(`/api/non-khataman/cicilan/${selected}`, { method: "DELETE" });
      await onSaved("Cicilan berhasil dihapus");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Gagal menghapus."); }
    finally { setSaving(false); }
  }
  return <Dialog title={`${row.nama} — Cicilan Non-Khataman`} onClose={onClose}>
    <p className="summary-line">Bayar <strong>{formatRupiah(hasil.bayar)}</strong> · Sisa <strong>{formatRupiah(hasil.sisa ?? 0)}</strong> · {hasil.keterangan}</p>
    {row.cicilan.length ? <ul className="cicilan-list">{row.cicilan.map((payment) => (
      <li key={payment.id}><button type="button" aria-current={payment.id === selected} onClick={() => selectPayment(payment)}>
        <span>{formatTanggal(payment.tanggal)}</span><span>{formatRupiah(payment.jumlah)}</span>
      </button></li>
    ))}</ul> : <p className="hint">Belum ada cicilan.</p>}
    {selected ? <button type="button" className="btn outline sm" onClick={reset}>Catat cicilan baru</button> : null}
    <form className="form-grid" onSubmit={(event) => void save(event)}>
      {error ? <p className="alert" role="alert">{error}</p> : null}
      <label htmlFor="non-tanggal">Tanggal Transaksi<input id="non-tanggal" type="date" required value={tanggal} onChange={(event) => setTanggal(event.target.value)} disabled={saving} /></label>
      <label htmlFor="non-jumlah">Jumlah Setoran (Rp)<input id="non-jumlah" inputMode="numeric" required value={jumlah} onChange={(event) => setJumlah(formatNominalInput(event.target.value))} disabled={saving} placeholder="Input jumlah setoran" /></label>
      <div className="dialog-actions">
        <button className="btn" type="submit" disabled={saving}><Icon name="check" />{saving ? "Memproses..." : "Simpan"}</button>
        <button className="btn danger" type="button" disabled={saving || !selected} onClick={() => void remove()}><Icon name="trash" />Hapus</button>
        <button className="btn outline" type="button" disabled={saving} onClick={onClose}>Batal</button>
      </div>
    </form>
  </Dialog>;
}
function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
}
