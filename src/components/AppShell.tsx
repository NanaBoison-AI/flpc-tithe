"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

export type NavLink = readonly [href: string, label: string];

const Logo = ({ h = 30 }: { h?: number }) => (
  <span className="grid shrink-0 place-items-center rounded-xl bg-white px-1.5 py-0.5 shadow-sm ring-1 ring-brand-100">
    <Image src="/flpc-logo.png" alt="First Love Church" width={Math.round(h * 508 / 281)} height={h} className="block" style={{ height: h, width: "auto" }} />
  </span>
);

const Bars = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
);
const Close = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
);

/**
 * Wide screens: the usual top menu bar.
 * Phones: a slim bar with a three-bar icon that opens a slide-in sidebar.
 */
export function AppShell({ links, email, roleLabel, onSignOut, children }: { links: readonly NavLink[]; email?: string; roleLabel?: string; onSignOut: () => void; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const close = useCallback(() => setOpen(false), []);

  // Close after navigating, on Escape, and lock page scroll while the sidebar is open.
  useEffect(() => { close(); }, [pathname, close]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, close]);
  // Keyboard/screen-reader focus: into the sidebar when it opens, back to the menu icon when it closes.
  useEffect(() => {
    if (open) { wasOpen.current = true; closeBtn.current?.focus(); }
    else if (wasOpen.current) { wasOpen.current = false; menuBtn.current?.focus(); }
  }, [open]);

  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="mx-auto max-w-6xl">
      <header className="glass sticky top-0 z-30 border-b border-white/80 shadow-[0_8px_24px_rgba(150,0,15,0.08)]">
        {/* Phone: menu icon + title */}
        <div className="flex items-center gap-1 p-1 xl:hidden">
          <button ref={menuBtn} type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="mobile-sidebar"
            className="flex h-12 w-12 items-center justify-center rounded-lg text-slate-800 active:bg-slate-100"><Bars /></button>
          <Logo /><span className="font-semibold">FLPC Tithe Manager</span>
        </div>
        {/* Laptop and wider: top menu bar with the signed-in user on the right */}
        <div className="hidden items-center gap-2 p-2 xl:flex">
          <Logo h={34} />
          <nav aria-label="Main" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {links.map(([h, l]) => <Link key={h} href={h} aria-current={active(h) ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-3 text-sm font-medium hover:bg-slate-100 ${active(h) ? "bg-brand-50 text-brand-800" : ""}`}>{l}</Link>)}
          </nav>
          <div className="flex shrink-0 items-center gap-2 border-l pl-3">
            {email && (
              <div className="max-w-[12rem] text-right leading-tight" aria-label="Signed in as">
                <p className="truncate text-xs font-medium text-slate-800" title={email}>{email}</p>
                {roleLabel && <p className="text-xs text-slate-500">{roleLabel}</p>}
              </div>
            )}
            <button onClick={onSignOut} className="whitespace-nowrap rounded-lg px-3 py-3 text-sm text-slate-600 hover:bg-slate-100">Sign out</button>
          </div>
        </div>
      </header>

      {/* Phone sidebar */}
      <div className={`fixed inset-0 z-40 xl:hidden ${open ? "visible" : "invisible [transition:visibility_0s_linear_200ms]"}`}>
        <div onClick={close} aria-hidden="true" className={`absolute inset-0 bg-slate-900/45 transition-opacity duration-200 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`} />
        <aside id="mobile-sidebar" role="dialog" aria-modal="true" aria-label="Menu"
          className={`absolute inset-y-0 left-0 glass-strong flex w-72 max-w-[85vw] flex-col shadow-xl transition-transform duration-200 motion-reduce:transition-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between border-b border-brand-100 p-2 pl-4">
            <span className="flex items-center gap-2"><Logo h={28} /><span className="font-semibold">FLPC Tithe Manager</span></span>
            <button ref={closeBtn} type="button" onClick={close} aria-label="Close menu" className="flex h-12 w-12 items-center justify-center rounded-lg text-slate-800 active:bg-slate-100"><Close /></button>
          </div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto p-2">
            <ul>{links.map(([h, l]) => (
              <li key={h}><Link href={h} onClick={close} aria-current={active(h) ? "page" : undefined}
                className={`flex min-h-12 items-center rounded-lg px-3 text-base font-medium active:bg-slate-100 ${active(h) ? "bg-brand-50 text-brand-800" : "text-slate-800"}`}>{l}</Link></li>
            ))}</ul>
          </nav>
          <div className="border-t p-3">
            {email && <div className="mb-2 leading-tight"><p className="truncate text-sm font-medium text-slate-800">{email}</p>{roleLabel && <p className="text-xs text-slate-500">{roleLabel}</p>}</div>}
            <button type="button" onClick={onSignOut} className="btn-secondary w-full">Sign out</button>
          </div>
        </aside>
      </div>

      <main className="p-4" inert={open}>{children}</main>
    </div>
  );
}
