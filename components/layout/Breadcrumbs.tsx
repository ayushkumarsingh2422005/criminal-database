"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaChevronRight } from "react-icons/fa6";
import { breadcrumbTrail } from "@/lib/nav";
import type { AppSessionUser } from "@/lib/types";
import { useCurrentBreadcrumbLabel } from "./BreadcrumbContext";

/** "Home › Criminal Management › Name" trail shown above every inner page. */
export function Breadcrumbs({ role }: { role: AppSessionUser["role"] }) {
  const pathname = usePathname();
  const detailLabel = useCurrentBreadcrumbLabel();
  const trail = breadcrumbTrail(pathname, role, detailLabel);

  if (trail.length <= 1) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-2">
      <ol className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-muted)]">
        {trail.map((crumb, index) => {
          const last = index === trail.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
              {crumb.href && !last ? (
                <Link
                  href={crumb.href}
                  className="font-medium hover:text-[var(--color-primary)] hover:underline"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "font-semibold text-slate-800" : undefined}
                >
                  {crumb.label}
                </span>
              )}
              {!last ? <FaChevronRight className="h-2.5 w-2.5 text-slate-400" aria-hidden /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
