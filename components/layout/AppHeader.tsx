"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { FaBars, FaRightFromBracket, FaXmark } from "react-icons/fa6";
import { AppContainer } from "@/components/layout/AppContainer";
import { QuickActions } from "@/components/layout/QuickActions";
import { NavIcon } from "@/components/layout/NavIcon";
import { isNavActive, navItemsFor, quickActionsFor } from "@/lib/nav";
import type { AppSessionUser } from "@/lib/types";

const ROLE_LABELS: Record<AppSessionUser["role"], string> = {
  superadmin: "Super Admin",
  admin: "PS Admin",
  io: "Investigation Officer",
};

export function AppHeader({ user }: { user: AppSessionUser }) {
  const pathname = usePathname();
  const router = useRouter();
  // Mobile menu closes by itself once the page changes.
  const [menuOnPath, setMenuOnPath] = useState<string | null>(null);
  const menuOpen = menuOnPath === pathname;

  const items = navItemsFor(user.role);
  const quick = quickActionsFor(user.role);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const roleLine = `${ROLE_LABELS[user.role]}${user.policeStationName ? ` · ${user.policeStationName}` : ""}`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[var(--color-navy)] text-white shadow-md">
      <AppContainer className="flex items-center justify-between gap-3 py-1.5">
        <Link href="/" className="flex min-w-0 items-center gap-3 transition hover:opacity-95">
          <Image
            src="/Jharkhand_Police_Logo_(India).svg.webp"
            alt="Jharkhand Police"
            width={48}
            height={48}
            unoptimized
            className="h-9 w-auto shrink-0 object-contain drop-shadow"
          />
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="font-serif text-base font-extrabold tracking-tight">C.P. &amp; D.W.</span>
            <span className="hidden truncate text-[10px] font-bold uppercase tracking-wider text-slate-300 sm:block">
              Criminal Database · <span className="text-amber-400">Ramgarh Police</span>
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 xl:flex">
          {items.map((item) => {
            const active = isNavActive(item.href, pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? "bg-white/10 text-white"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <NavIcon
                  name={item.icon}
                  className={`h-3.5 w-3.5 ${active ? "text-sky-400" : "text-slate-400"}`}
                />
                <span className={active ? "border-b-2 border-[var(--color-accent)] pb-0.5" : ""}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          {quick.length > 0 ? <QuickActions role={user.role} /> : null}

          <div className="hidden text-right text-xs leading-tight lg:block">
            <div className="max-w-[14rem] truncate font-semibold text-white">{user.email}</div>
            <div className="text-[10px] text-sky-300">{roleLine}</div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="hidden items-center gap-1.5 rounded-lg border border-sky-400/30 bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white shadow-sm transition hover:bg-sky-900 active:scale-95 sm:flex"
          >
            <FaRightFromBracket className="h-3.5 w-3.5 text-sky-300" aria-hidden />
            Logout
          </button>

          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOnPath(menuOpen ? null : pathname)}
            className="rounded-lg border border-white/20 p-2 text-white transition hover:bg-white/10 xl:hidden"
          >
            {menuOpen ? <FaXmark className="h-4 w-4" /> : <FaBars className="h-4 w-4" />}
          </button>
        </div>
      </AppContainer>

      {menuOpen ? (
        <div className="border-t border-white/10 bg-[var(--color-navy-soft)] xl:hidden">
          <AppContainer className="space-y-4 py-4">
            <nav aria-label="Mobile" className="grid gap-1 sm:grid-cols-2">
              {items.map((item) => {
                const active = isNavActive(item.href, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuOnPath(null)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                      active ? "bg-white/15 text-white" : "text-slate-200 hover:bg-white/10"
                    }`}
                  >
                    <NavIcon
                      name={item.icon}
                      className={`h-4 w-4 ${active ? "text-[var(--color-accent)]" : "text-slate-400"}`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
              <div className="min-w-0 text-xs leading-tight">
                <div className="truncate font-semibold text-white">{user.email}</div>
                <div className="text-[11px] text-sky-300">{roleLine}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-white"
              >
                <FaRightFromBracket className="h-3.5 w-3.5 text-sky-300" aria-hidden />
                Logout
              </button>
            </div>
          </AppContainer>
        </div>
      ) : null}
    </header>
  );
}
