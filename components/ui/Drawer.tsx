"use client";

import { ReactNode, useEffect } from "react";
import { IconButton } from "./IconButton";
import { IconX } from "./icons";

/** Right-hand slide-over panel. Esc or a click on the backdrop closes it. */
export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  width = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close panel"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--color-navy)]/55 backdrop-blur-[1px]"
      />
      <aside
        className={`animate-drawer-in relative z-10 flex h-full w-full ${width} flex-col bg-white shadow-2xl`}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--color-border)] border-l-4 border-l-[var(--color-primary)] bg-slate-50/70 px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle ? <p className="text-xs text-[var(--color-muted)]">{subtitle}</p> : null}
          </div>
          <IconButton label="Close" variant="ghost" onClick={onClose}>
            <IconX />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer ? (
          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[var(--color-border)] bg-slate-50/70 px-4 py-3">
            {footer}
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
