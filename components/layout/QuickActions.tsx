"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaBoltLightning, FaChevronDown } from "react-icons/fa6";
import { quickActionsFor } from "@/lib/nav";
import type { AppSessionUser } from "@/lib/types";
import { NavIcon } from "./NavIcon";

/** Header dropdown with the actions people use most. */
export function QuickActions({ role }: { role: AppSessionUser["role"] }) {
  const pathname = usePathname();
  // Remember which page the menu was opened on, so it closes by itself after navigating.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const ref = useRef<HTMLDivElement>(null);
  const actions = quickActionsFor(role);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpenOn(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenOn(null);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-accent)] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-900 shadow-sm transition hover:bg-amber-400"
      >
        <FaBoltLightning className="h-3 w-3" aria-hidden />
        <span className="hidden sm:inline">Quick actions</span>
        <span className="sm:hidden">Quick</span>
        <FaChevronDown className={`h-2.5 w-2.5 transition ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>

      {open ? (
        <ul
          role="menu"
          className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-[var(--color-border)] bg-white py-1 text-slate-800 shadow-xl"
        >
          {actions.map((action) => (
            <li key={action.href} role="none">
              <Link
                role="menuitem"
                href={action.href}
                onClick={() => setOpenOn(null)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium hover:bg-[var(--color-primary-light)] hover:text-[var(--color-primary)]"
              >
                <NavIcon name={action.icon} className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                {action.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
