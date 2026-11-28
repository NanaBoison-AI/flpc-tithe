"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = readonly [href: string, label: string];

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
export function AppShell({ links, email, onSignOut, children }: { links: readonly NavLink[]; email?: string; onSignOut: () => void; children: React.ReactNode }) {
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
    <div className="mx-auto max-w-5xl">
      <header className="sticky top-0 z-30 border-b bg-white">
        {/* Phone: menu icon + title */}
        <div className="flex items-center gap-1 p-1 md:hidden">
          <button ref={menuBtn} type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="mobile-sidebar"
            className="flex h-12 w-12 items-center justify-center rounded-lg text-slate-800 active:bg-slate-100"><Bars /></button>
          <span className="font-semibold">FLPC Tithe Manager</span>
        </div>
        {/* Wide screens: top menu bar */}
        <nav aria-label="Main" className="hidden items-center gap-1 overflow-x-auto p-2 md:flex">
          {links.map(([h, l]) => <Link key={h} href={h} aria-current={active(h) ? "page" : undefined} className={`whitespace-nowrap rounded-lg px-3 py-3 text-sm font-medium hover:bg-slate-100 ${active(h) ? "bg-indigo-50 text-indigo-800" : ""}`}>{l}</Link>)}
          <button onClick={onSignOut} className="ml-auto whitespace-nowrap rounded-lg px-3 py-3 text-sm text-slate-600">Sign out</button>
        </nav>
      </header>

      {/* Phone sidebar */}
      <div className={`fixed inset-0 z-40 md:hidden ${open ? "visible" : "invisible [transition:visibility_0s_linear_200ms]"}`}>
        <div onClick={close} aria-hidden="true" className={`absolute inset-0 bg-black/40 transition-opacity duration-200 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`} />
        <aside id="mobile-sidebar" role="dialog" aria-modal="true" aria-label="Menu"
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl transition-transform duration-200 motion-reduce:transition-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex items-center justify-between border-b p-2 pl-4">
            <span className="font-semibold">FLPC Tithe Manager</span>
            <button ref={closeBtn} type="button" onClick={close} aria-label="Close menu" className="flex h-12 w-12 items-center justify-center rounded-lg text-slate-800 active:bg-slate-100"><Close /></button>
          </div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto p-2">
            <ul>{links.map(([h, l]) => (
              <li key={h}><Link href={h} onClick={close} aria-current={active(h) ? "page" : undefined}
                className={`flex min-h-12 items-center rounded-lg px-3 text-base font-medium active:bg-slate-100 ${active(h) ? "bg-indigo-50 text-indigo-800" : "text-slate-800"}`}>{l}</Link></li>
            ))}</ul>
          </nav>
          <div className="border-t p-3">
            {email && <p className="mb-2 truncate text-sm text-slate-600">{email}</p>}
            <button type="button" onClick={onSignOut} className="btn-secondary w-full">Sign out</button>
          </div>
        </aside>
      </div>

      <main className="p-4" inert={open}>{children}</main>
    </div>
  );
}
