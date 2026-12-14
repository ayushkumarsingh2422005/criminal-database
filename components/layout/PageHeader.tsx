"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode } from "react";
import { useAppSession } from "@/components/session/SessionProvider";
import { backTarget } from "@/lib/nav";

/**
 * Standard page title block. Nested pages automatically get a "← Parent" link;
 * pass `backHref` / `backLabel` only to override it.
 */
export function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel,
  actions,
}: {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
}) {
  const pathname = usePathname();
  const session = useAppSession();
  const auto = backTarget(pathname, session.role);
  const href = backHref ?? auto?.href;
  const label = backLabel ?? (backHref ? "← Back" : auto?.label) ?? "← Back";

  return (
    <header className="mb-4 flex w-full flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border)] pb-3">
      <section className="min-w-0 flex-1">
        {href && (
          <Link
            href={href}
            className="inline-flex items-center text-sm font-medium text-[var(--color-primary)] hover:underline"
          >
            {label}
          </Link>
        )}
        <h1
          className={`text-xl font-bold tracking-tight sm:text-2xl text-[var(--color-navy)] ${href ? "mt-1" : ""}`}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 max-w-4xl text-xs sm:text-sm text-[var(--color-muted)]">{subtitle}</p>
        )}
      </section>
      {actions && <section className="shrink-0">{actions}</section>}
    </header>
  );
}
