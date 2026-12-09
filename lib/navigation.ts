export function normalizeRajabanPath(pathname: string | null): string {
 const path=(pathname??"/").replace(/\/+$/,"")||"/";
 return path==="/menu-2"?"/anggaran-realisasi":path;
}
