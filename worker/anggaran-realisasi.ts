import { SUMBER_DANA, jumlah, validMoney, validQty, type AnggaranRow, type RekonsiliasiRow, type SumberDana } from "../lib/anggaran-realisasi";

type Env = { DB: D1Database };
type DbAnggaran = {urutan:number;uraian:string;anggaran_qty:number;anggaran_satuan:string;anggaran_harga:number;realisasi_qty:number;realisasi_satuan:string;realisasi_harga:number};
type DbRekon = {urutan:number;sumber_dana:SumberDana|null;dana_keluar:number};
export class AnggaranInputError extends Error {}
export async function bacaAnggaran(env:Env) {
  const [a,r,k,n] = await Promise.all([
    env.DB.prepare("SELECT urutan,uraian,anggaran_qty,anggaran_satuan,anggaran_harga,realisasi_qty,realisasi_satuan,realisasi_harga FROM anggaran_realisasi_baris ORDER BY urutan").all<DbAnggaran>(),
    env.DB.prepare("SELECT urutan,sumber_dana,dana_keluar FROM rekonsiliasi_baris ORDER BY urutan").all<DbRekon>(),
    env.DB.prepare("SELECT COALESCE(SUM(jumlah),0) AS total FROM cicilan").first<{total:number}>(),
    env.DB.prepare("SELECT s.jenjang,COALESCE(SUM(c.jumlah),0) AS total FROM non_khataman_santri s JOIN non_khataman_cicilan c ON c.santri_id=s.id WHERE s.jenjang IN ('ULA','WUSTHO') GROUP BY s.jenjang").all<{jenjang:string;total:number}>(),
  ]);
  const sumber:Record<SumberDana,number> = {
    KHATAMAN:Number(k?.total??0),
    "NON KHATAMAN - ULA":0,
    "NON KHATAMAN - WUSTHO":0,
  };
  for (const row of n.results) {
    if (row.jenjang === "ULA") sumber["NON KHATAMAN - ULA"] = Number(row.total);
    if (row.jenjang === "WUSTHO") sumber["NON KHATAMAN - WUSTHO"] = Number(row.total);
  }
  const anggaran:AnggaranRow[] = a.results.map(x=>({
    urutan:x.urutan,uraian:x.uraian,anggaranQty:x.anggaran_qty,anggaranSatuan:x.anggaran_satuan,anggaranHarga:x.anggaran_harga,realisasiQty:x.realisasi_qty,realisasiSatuan:x.realisasi_satuan,realisasiHarga:x.realisasi_harga,
  }));
  const rekonsiliasi:RekonsiliasiRow[] = r.results.map(x=>({urutan:x.urutan,sumberDana:x.sumber_dana,danaKeluar:x.dana_keluar}));
  return {anggaran,rekonsiliasi,sumber};
}
function obj(v:unknown):Record<string,unknown> {return v !== null && typeof v==="object" && !Array.isArray(v)?v as Record<string,unknown>:{};}
function text(v:unknown,n:number):v is string {return typeof v==="string"&&v.length<=n;}
export function validasiAnggaran(data:unknown) {
  const record=obj(data);
  if (!Array.isArray(record.anggaran)||!Array.isArray(record.rekonsiliasi)||record.anggaran.length<20||record.anggaran.length>500||record.rekonsiliasi.length<3||record.rekonsiliasi.length>100) throw new AnggaranInputError("Jumlah baris tidak valid.");
  const anggaran:AnggaranRow[] = record.anggaran.map((item:unknown,i:number)=>{
    const x=obj(item);
    if(x.urutan!==i+1||!text(x.uraian,300)||!text(x.anggaranSatuan,40)||!text(x.realisasiSatuan,40)||!validQty(x.anggaranQty)||!validQty(x.realisasiQty)||!validMoney(x.anggaranHarga)||!validMoney(x.realisasiHarga)||!Number.isSafeInteger(jumlah(x.anggaranQty,x.anggaranHarga))||!Number.isSafeInteger(jumlah(x.realisasiQty,x.realisasiHarga))) throw new AnggaranInputError("Isi anggaran baris "+(i+1)+" tidak valid.");
    return {urutan:i+1,uraian:x.uraian,anggaranQty:x.anggaranQty,anggaranSatuan:x.anggaranSatuan,anggaranHarga:x.anggaranHarga,realisasiQty:x.realisasiQty,realisasiSatuan:x.realisasiSatuan,realisasiHarga:x.realisasiHarga} as AnggaranRow;
  });
  const rekonsiliasi:RekonsiliasiRow[] = record.rekonsiliasi.map((item:unknown,i:number)=>{
    const x=obj(item);
    if(x.urutan!==i+1||(x.sumberDana!==null&&!SUMBER_DANA.includes(x.sumberDana as SumberDana))||!validMoney(x.danaKeluar)) throw new AnggaranInputError("Isi rekonsiliasi baris "+(i+1)+" tidak valid.");
    return {urutan:i+1,sumberDana:x.sumberDana as SumberDana|null,danaKeluar:x.danaKeluar};
  });
  const seen=rekonsiliasi.map(r=>r.sumberDana).filter(Boolean);
  if(new Set(seen).size!==seen.length)throw new AnggaranInputError("Sumber Dana tidak boleh dipilih lebih dari satu baris karena akan menggandakan Dana Masuk.");
  return {anggaran,rekonsiliasi};
}
export async function simpanAnggaran(env:Env,data:unknown) {
  const {anggaran,rekonsiliasi}=validasiAnggaran(data);
  const a=anggaran.map(r=>env.DB.prepare("INSERT INTO anggaran_realisasi_baris (urutan,uraian,anggaran_qty,anggaran_satuan,anggaran_harga,realisasi_qty,realisasi_satuan,realisasi_harga) VALUES (?,?,?,?,?,?,?,?)").bind(r.urutan,r.uraian,r.anggaranQty,r.anggaranSatuan,r.anggaranHarga,r.realisasiQty,r.realisasiSatuan,r.realisasiHarga));
  const b=rekonsiliasi.map(r=>env.DB.prepare("INSERT INTO rekonsiliasi_baris (urutan,sumber_dana,dana_keluar) VALUES (?,?,?)").bind(r.urutan,r.sumberDana,r.danaKeluar));
  await env.DB.batch([env.DB.prepare("DELETE FROM anggaran_realisasi_baris"),env.DB.prepare("DELETE FROM rekonsiliasi_baris"),...a,...b]);
}
