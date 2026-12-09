"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { normalizeRajabanPath } from "@/lib/navigation";
import { ROLE_LABEL } from "@/lib/validate";
import { Icon } from "./Icons";
import { Providers, useAuth } from "./Providers";

type MenuItem = { href: string; label: string; glyph: "list" | "budget" | "users" };
const menu: MenuItem[] = [
  { href: "/", label: "Catatan Iuran", glyph: "list" },
  { href: "/anggaran-realisasi", label: "Anggaran & Realisasi", glyph: "budget" },
  { href: "/pengguna", label: "Pengguna", glyph: "users" },
];

function NavigationIcon({ name }: { name: MenuItem["glyph"] | "menu" }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return <svg viewBox="0 0 24 24" className="rajaban-nav-icon" aria-hidden="true" focusable="false" {...common}>
    {name === "list" ? <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 9h9M8 13h9M8 17h6" /></> :
     name === "budget" ? <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 9v12M13 14h5M13 18h4" /></> :
     name === "users" ? <><circle cx="9" cy="8" r="3" /><path d="M3.5 20v-1.5A5.5 5.5 0 0 1 9 13a5.5 5.5 0 0 1 5.5 5.5V20M17 5.5a3 3 0 0 1 0 5M17 14a5 5 0 0 1 3.5 5" /></> :
     <path d="M4 6h16M4 12h16M4 18h16" />}
  </svg>;
}

function Brand() {
  return <Link href="/" className="rajaban-brand" aria-label="Rajaban — Madrasah Diniyah Bani Husen Pangandaran">
    <img src="/madrasah-bani-husen.png" alt="Logo Madrasah Diniyah Bani Husen" width={56} height={56} />
    <span><strong>Madrasah Diniyah</strong><small>Bani Husen · Pangandaran</small></span>
  </Link>;
}

function Navigation({ children }: { children: ReactNode }) {
  const { user, loading, setUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isLoggedIn = Boolean(user);
  const visible = menu.filter(item => item.href === "/" || (user && (item.href !== "/pengguna" || user.role === "admin")));
  const page = normalizeRajabanPath(pathname);
  const active = visible.find(item => item.href === page);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  async function keluar() {
    try { await api("/api/keluar", { method: "POST" }); }
    finally { setUser(null); setOpen(false); router.push("/"); }
  }

  return <div className={"rajaban-layout" + (isLoggedIn ? " is-authenticated" : " is-guest")}>
    <a className="skip" href="#isi">Lewati ke isi</a>
    {isLoggedIn ? <>
      <button type="button" className={"rajaban-scrim" + (open ? " open" : "")} aria-label="Tutup menu navigasi" aria-hidden={!open} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} />
      <aside className={"rajaban-sidebar" + (open ? " open" : "")} id="rajaban-navigation" aria-label="Navigasi Rajaban">
        <div className="rajaban-sidebar-brand"><Brand /><button type="button" className="rajaban-side-close" aria-label="Tutup menu" onClick={() => setOpen(false)}>×</button></div>
        <nav className="rajaban-side-nav" aria-label="Menu utama">
          <p className="rajaban-nav-caption">KEUANGAN KEGIATAN</p>
          {visible.map(item => <Link href={item.href} key={item.href} className="rajaban-nav-link" aria-current={active?.href === item.href ? "page" : undefined} onClick={() => setOpen(false)}>
            <NavigationIcon name={item.glyph} /><span>{item.label}</span>
          </Link>)}
        </nav>
        <div className="rajaban-sidebar-event">
          <span>AGENDA MADRASAH</span>
          <strong>Isra&apos; Mi&apos;raj · Haul Masyayikh</strong>
          <small>Khotmil Qur&apos;an wal Kutub</small>
        </div>
        <div className="rajaban-side-account">
          <span className="rajaban-avatar">{(user?.displayName || "P").slice(0, 1).toUpperCase()}</span>
          <div><strong>{user?.displayName}</strong><small>{user ? ROLE_LABEL[user.role] : ""}</small></div>
          <button type="button" className="rajaban-logout" aria-label="Keluar dari akun" title="Keluar" onClick={() => void keluar()}><Icon name="logout" /></button>
        </div>
      </aside>
    </> : null}
    <div className="rajaban-workspace">
      <header className={"rajaban-topbar" + (!isLoggedIn && page === "/" ? " rajaban-public-hero" : "")}>
        {isLoggedIn ? <>
          <div className="rajaban-topbar-heading">
            <button type="button" className="rajaban-hamburger" aria-label={open ? "Tutup menu" : "Buka menu"} aria-controls="rajaban-navigation" aria-expanded={open} onClick={() => setOpen(value => !value)}><NavigationIcon name="menu" /></button>
            <span><small>Administrasi Kegiatan · Rajaban</small><strong>{active?.label ?? (page === "/masuk" ? "Masuk" : "Rajaban")}</strong></span>
          </div>
          <div className="rajaban-topbar-account"><span className="rajaban-online-dot" /><small>{user ? ROLE_LABEL[user.role] : ""}</small><span className="rajaban-avatar" title={user?.displayName}>{(user?.displayName || "P").slice(0, 1).toUpperCase()}</span></div>
        </> : <>
          {page === "/" ? <div className="rajaban-public-hero-content"><div className="rajaban-public-hero-brand"><img src="/madrasah-bani-husen.png" alt="Logo Madrasah Diniyah Bani Husen" width={64} height={64}/><div><span>MADRASAH DINIYAH</span><strong>Bani Husen</strong><small>Pangandaran</small></div></div><div className="rajaban-public-hero-copy"><h1>Rajaban</h1><p>Peringatan Isra&apos; Mi&apos;raj, Haul Masyayikh dan Khotmil Qur&apos;an wal Kutub.</p></div></div> : <Brand />}
          <div className="rajaban-guest-actions">
            <Link href="/" className="rajaban-guest-link" aria-current={page === "/" ? "page" : undefined}>Catatan Iuran</Link>
            {!loading && <Link href="/masuk" className="btn sm"><Icon name="login" />Masuk</Link>}
          </div>
        </>}
      </header>
      <main id="isi" className="rajaban-main">{children}</main>
      <footer className="rajaban-footer">© Madrasah Diniyah Bani Husen Pangandaran · Administrasi Rajaban</footer>
      {isLoggedIn ? <nav className="rajaban-bottom-nav" aria-label="Navigasi ponsel">
        {visible.map(item => <Link href={item.href} key={item.href} className="rajaban-bottom-link" aria-current={active?.href === item.href ? "page" : undefined} onClick={() => setOpen(false)}>
          <span className="rajaban-bottom-icon"><NavigationIcon name={item.glyph} /></span><span>{item.label}</span>
        </Link>)}
        <button type="button" className="rajaban-bottom-link" aria-label="Lainnya: buka semua menu" aria-controls="rajaban-navigation" aria-expanded={open} aria-pressed={open} onClick={() => setOpen(value => !value)}>
          <span className="rajaban-bottom-icon"><NavigationIcon name="menu" /></span><span>Lainnya</span>
        </button>
      </nav> : null}
    </div>
  </div>;
}

export function Shell({ children }: { children: ReactNode }) {
  return <Providers><Navigation>{children}</Navigation></Providers>;
}
