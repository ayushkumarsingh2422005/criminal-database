import Link from "next/link";
import type { IconType } from "react-icons";
import {
  FaBuildingColumns,
  FaClipboardList,
  FaFolderOpen,
  FaSquareCheck,
  FaUserShield,
  FaUsers,
} from "react-icons/fa6";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/layout/PageHeader";
import { getSessionFromCookies } from "@/lib/auth";
import { redirect } from "next/navigation";

const panels: {
  href: string;
  title: string;
  description: string;
  icon: IconType;
  superadminOnly?: boolean;
}[] = [
  {
    href: "/criminals",
    title: "Criminal Management",
    description: "Add, edit, and manage criminal records across all police stations.",
    icon: FaFolderOpen,
    superadminOnly: true,
  },
  {
    href: "/admin/users",
    title: "Admin Management",
    description: "Create and manage admin accounts. Superadmin only.",
    icon: FaUserShield,
    superadminOnly: true,
  },
  {
    href: "/admin/case-types",
    title: "Case Type Management",
    description: "Manage crime/case types used in criminal records.",
    icon: FaClipboardList,
    superadminOnly: true,
  },
  {
    href: "/admin/verification",
    title: "Verification Settings",
    description: "Set how often criminals must be physically verified (e.g. every 30 days).",
    icon: FaSquareCheck,
    superadminOnly: true,
  },
  {
    href: "/admin/police-stations",
    title: "Police Station Management",
    description: "Manage police stations for Case PS field.",
    icon: FaBuildingColumns,
    superadminOnly: true,
  },
  {
    href: "/investigation-officers",
    title: "Investigation Officers",
    description: "Manage IO accounts for all police stations.",
    icon: FaUsers,
    superadminOnly: true,
  },
];

export default async function AdminControlPage() {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");

  const visible = panels.filter(
    (p) => !p.superadminOnly || session.role === "superadmin"
  );

  return (
    <section className="w-full space-y-6">
      <PageHeader
        title="Admin Control"
        subtitle="System configuration and user management."
      />

      <section className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((panel) => {
          const Icon = panel.icon;
          return (
            <Link key={panel.href} href={panel.href} className="group block h-full w-full">
              <Card className="h-full w-full transition group-hover:border-[var(--color-primary)] group-hover:shadow-md">
                <section className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)] text-lg text-white shadow-sm transition group-hover:bg-[var(--color-primary-dark)]">
                    <Icon aria-hidden />
                  </span>
                  <section>
                    <h2 className="font-semibold text-slate-900 group-hover:text-[var(--color-primary)]">
                      {panel.title}
                    </h2>
                    <p className="mt-1 text-sm text-[var(--color-muted)]">
                      {panel.description}
                    </p>
                  </section>
                </section>
              </Card>
            </Link>
          );
        })}
      </section>
    </section>
  );
}
