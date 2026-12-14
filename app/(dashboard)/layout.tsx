import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth";
import { buildAppSessionUser } from "@/lib/session-user";
import { AppShell } from "@/components/layout/AppShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionFromCookies();
  if (!session) redirect("/login");

  const user = await buildAppSessionUser(session);

  return <AppShell user={user}>{children}</AppShell>;
}
