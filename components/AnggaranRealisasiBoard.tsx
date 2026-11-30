"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { formatNominalInput, formatRupiah } from "@/lib/uang";
import { type AnggaranRow, type RekonsiliasiRow, type SumberDana, SUMBER_DANA, jumlah, ringkasanAnggaran, ringkasanRekonsiliasi } from "@/lib/anggaran-realisasi";
import { useAuth, useToast } from "./Providers";

type Data = { anggaran: AnggaranRow[]; rekonsiliasi: RekonsiliasiRow[]; sumber: Record<SumberDana, number> };
function money(raw: string) { const clean=raw.replace(/\D/g, ""); return clean ? Math.min(Number(clean),1_000_000_000_000):0; }
function qty(raw:string) { if (!raw.trim()) return 0; const val=Number(raw.replace(",",".")); return Number.isFinite(val)&&val>=0?Math.min(val,1_000_000):0; }
function NumericInput({value,onChange,disabled,kind="money",label}:{value:number;onChange:(x:number)=>void;disabled:boolean;kind?:"money"|"qty";label:string}) {
  const [focused,setFocused]=useState(false);
  const [typed,setTyped]=useState("");
  const shown=focused ? typed : kind==="money" ? formatNominalInput(String(value)) : String(value||"");
  return <input className="finance-input finance-cell-input finance-numeric" aria-label={label} inputMode={kind==="qty"?"decimal":"numeric"} value={shown} disabled={disabled}
    onFocus={()=>{setFocused(true);setTyped(kind==="money"?formatNominalInput(String(value)):String(value||""));}}
    onBlur={()=>setFocused(false)}
    onChange={e=>{const raw=e.target.value;const val=kind==="money"?money(raw):qty(raw);setTyped(kind==="money"?formatNominalInput(raw):raw.replace(/[^0-9.,]/g,""));onChange(val);}} />;
}
export function AnggaranRealisasiBoard() {
  const {user,loading:authLoading}=useAuth();
  const notify=useToast();
  const editor=user?.role==="admin";
  const [data,setData]=useState<Data|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [dirty,setDirty]=useState(false);
  const [saving,setSaving]=useState(false);
  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try { const result=await api<Data>("/api/anggaran-realisasi");setData(result);setDirty(false); }
    catch(e){setError(e instanceof Error?e.message:"Gagal memuat anggaran dan realisasi.");}
    finally {setLoading(false);}
  },[]);
  useEffect(()=>{if(!authLoading&&user)void load();},[authLoading,user,load]);
  const anggaran=data?.anggaran??[];
  const rekonsiliasi=data?.rekonsiliasi??[];
  const totalA=useMemo(()=>ringkasanAnggaran(anggaran),[anggaran]);
  const totalR=useMemo(()=>ringkasanRekonsiliasi(rekonsiliasi,data?.sumber??{"KHATAMAN":0,"NON KHATAMAN - ULA":0,"NON KHATAMAN - WUSTHO":0}),[rekonsiliasi,data?.sumber]);
  function updateA(index:number,field:keyof AnggaranRow,value:string|number) {
    setData(current=>current?{...current,anggaran:current.anggaran.map((r,i)=>i===index?{...r,[field]:value}:r)}:current);setDirty(true);
  }
  function updateR(index:number,field:keyof RekonsiliasiRow,value:string|number|null) {
    setData(current=>current?{...current,rekonsiliasi:current.rekonsiliasi.map((r,i)=>i===index?{...r,[field]:value}:r)}:current);setDirty(true);
  }
  async function save() {
    if(!data||saving||!editor)return;
    const sources=rekonsiliasi.map(r=>r.sumberDana).filter(Boolean);
    if(new Set(sources).size!==sources.length){setError("Satu sumber dana hanya boleh dipilih di satu baris, agar Dana Masuk tidak dihitung ganda.");return;}
    setSaving(true);setError("");
    try {
      await api("/api/anggaran-realisasi",{method:"PUT",body:JSON.stringify({anggaran:data.anggaran,rekonsiliasi:data.rekonsiliasi})});
      notify("Anggaran dan rekonsiliasi berhasil disimpan.");setDirty(false);await load();
    } catch(e){setError(e instanceof Error?e.message:"Gagal menyimpan.");}
    finally{setSaving(false);}
  }
  if(authLoading)return <div className="page">Memeriksa akses...</div>;
  if(!user)return <div className="page"><h1>Anggaran &amp; Realisasi</h1><p>Masuk terlebih dahulu untuk membuka halaman ini.</p></div>;
  return <div className="page finance-page">
    <div className="section-head finance-page-heading"><div><p className="finance-eyebrow">ADMINISTRASI KEUANGAN</p><h1>Anggaran &amp; Realisasi</h1><p className="hint">Ringkasan rencana biaya, pelaksanaan, dan rekonsiliasi sumber dana.</p></div>
      <div className="finance-toolbar">{editor?<button type="button" className="btn" disabled={saving||!dirty} onClick={()=>void save()}>{saving?"Menyimpan...":"Simpan Perubahan"}</button>:<span className="hint">Mode baca</span>}<button type="button" className="btn outline" disabled={saving||loading} onClick={()=>{if(dirty&&!window.confirm("Batalkan perubahan yang belum disimpan?"))return;void load();}}>Muat Ulang</button></div>
    </div>
    {error?<div className="alert" role="alert">{error}</div>:null}
    {loading?<p>Memuat data...</p>:data?<><section className="finance-section">
      <div className="section-head finance-section-heading"><div><span className="finance-section-index">01</span><h2>Pencatatan Anggaran &amp; Realisasi</h2></div>{editor?<button type="button" className="btn outline sm" onClick={()=>{setData(c=>c?{...c,anggaran:[...c.anggaran,{urutan:c.anggaran.length+1,uraian:"",anggaranQty:0,anggaranSatuan:"",anggaranHarga:0,realisasiQty:0,realisasiSatuan:"",realisasiHarga:0}]}:c);setDirty(true);}}>Tambah Baris</button>:null}</div>
      <div className="card finance-table-card"><div className="finance-table-topline"><span>Rincian anggaran kegiatan</span><span>{anggaran.length} baris · Geser tabel untuk melihat kolom lain</span></div><div className="table-shell finance-scroll" role="region" tabIndex={0} aria-label="Pencatatan Anggaran dan Realisasi"><table className="data finance-table">
      <colgroup><col style={{width:32}}/><col style={{width:140}}/>{[60,73,100,108,60,73,100,108,108].map((width,i)=><col key={i} style={{width}}/>)}</colgroup>
      <thead><tr><th rowSpan={2} className="finance-col-no">No.</th><th rowSpan={2} className="finance-uraian">Uraian</th><th colSpan={4} className="finance-group finance-anggaran-group">Anggaran</th><th colSpan={4} className="finance-group finance-realisasi-group">Realisasi</th><th rowSpan={2} className="finance-col-saldo">Saldo</th></tr>
      <tr>{["Qty","Satuan","Harga","Jumlah","Qty","Satuan","Harga","Jumlah"].map((x,i)=><th key={i}>{x}</th>)}</tr></thead>
      <tbody>{anggaran.map((r,i)=>{const a=jumlah(r.anggaranQty,r.anggaranHarga),b=jumlah(r.realisasiQty,r.realisasiHarga);
      return <tr key={r.urutan}><td className="num finance-col-no">{r.urutan}</td><td className="finance-uraian-cell"><input aria-label={"Uraian "+r.urutan} className="finance-input finance-cell-input finance-uraian-input" maxLength={300} disabled={!editor} value={r.uraian} onChange={e=>updateA(i,"uraian",e.target.value)} /></td>
        <td><NumericInput value={r.anggaranQty} kind="qty" disabled={!editor} label={"Anggaran Qty "+r.urutan} onChange={v=>updateA(i,"anggaranQty",v)} /></td>
        <td><input className="finance-input finance-cell-input finance-satuan" aria-label={"Anggaran Satuan "+r.urutan} maxLength={40} disabled={!editor} value={r.anggaranSatuan} onChange={e=>updateA(i,"anggaranSatuan",e.target.value)} /></td>
        <td><NumericInput value={r.anggaranHarga} disabled={!editor} label={"Anggaran Harga "+r.urutan} onChange={v=>updateA(i,"anggaranHarga",v)} /></td>
        <td className="num finance-computed">{formatRupiah(a)}</td>
        <td><NumericInput value={r.realisasiQty} kind="qty" disabled={!editor} label={"Realisasi Qty "+r.urutan} onChange={v=>updateA(i,"realisasiQty",v)} /></td>
        <td><input className="finance-input finance-cell-input finance-satuan" aria-label={"Realisasi Satuan "+r.urutan} maxLength={40} disabled={!editor} value={r.realisasiSatuan} onChange={e=>updateA(i,"realisasiSatuan",e.target.value)} /></td>
        <td><NumericInput value={r.realisasiHarga} disabled={!editor} label={"Realisasi Harga "+r.urutan} onChange={v=>updateA(i,"realisasiHarga",v)} /></td>
        <td className="num finance-computed">{formatRupiah(b)}</td><td className="num finance-computed">{formatRupiah(a-b)}</td>
      </tr>})}</tbody><tfoot><tr><td/><td>TOTAL</td><td/><td/><td/><td className="num">{formatRupiah(totalA.anggaran)}</td><td/><td/><td/><td className="num">{formatRupiah(totalA.realisasi)}</td><td className="num">{formatRupiah(totalA.saldo)}</td></tr></tfoot></table></div></div>
    </section><section className="finance-section">
      <div className="section-head finance-section-heading"><div><span className="finance-section-index">02</span><h2>Rekonsiliasi</h2><p className="hint">Dana Masuk dihitung otomatis dari iuran. Pembayaran Non-Khataman tanpa jenjang belum termasuk kelompok ULA/WUSTHO.</p></div>{editor?<button type="button" className="btn outline sm" onClick={()=>{setData(c=>c?{...c,rekonsiliasi:[...c.rekonsiliasi,{urutan:c.rekonsiliasi.length+1,sumberDana:null,danaKeluar:0}]}:c);setDirty(true);}}>Tambah Baris</button>:null}</div>
      <div className="card finance-table-card"><div className="finance-table-topline"><span>Pergerakan sumber dana</span><span>{rekonsiliasi.length} baris · Nilai pemasukan otomatis</span></div><div className="table-shell finance-scroll" role="region" tabIndex={0} aria-label="Rekonsiliasi sumber dana"><table className="data finance-rekon"><thead><tr><th>No.</th><th>Sumber Dana</th><th className="num">Dana Masuk</th><th className="num">Dana Keluar</th><th className="num">Saldo</th></tr></thead>
      <tbody>{rekonsiliasi.map((r,i)=>{const incoming=r.sumberDana?data.sumber[r.sumberDana]:0;return <tr key={r.urutan}><td className="num">{r.urutan}</td><td><select aria-label={"Sumber Dana "+r.urutan} value={r.sumberDana??""} disabled={!editor} className="finance-select finance-cell-input" onChange={e=>updateR(i,"sumberDana",e.target.value||null)}><option value="">— Pilih Sumber —</option>{SUMBER_DANA.map(s=><option value={s} key={s}>{s}</option>)}</select></td><td className="num finance-computed">{formatRupiah(incoming)}</td><td><NumericInput value={r.danaKeluar} label={"Dana Keluar "+r.urutan} disabled={!editor} onChange={v=>updateR(i,"danaKeluar",v)} /></td><td className="num finance-computed">{formatRupiah(incoming-r.danaKeluar)}</td></tr>})}</tbody>
      <tfoot><tr><td/><td>TOTAL</td><td className="num">{formatRupiah(totalR.danaMasuk)}</td><td className="num">{formatRupiah(totalR.danaKeluar)}</td><td className="num">{formatRupiah(totalR.saldo)}</td></tr></tfoot></table></div></div>
    </section></>:null}
  </div>;
}
