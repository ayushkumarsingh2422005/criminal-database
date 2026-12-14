import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/auth";
import { buildAppSessionUser } from "@/lib/session-user";
import { AppShell } from "@/components/layout/AppShell";
import { HomePageView } from "@/components/home/HomePageView";
import type { AppSessionUser } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function Home() {
  const session = await getSessionFromCookies();
  if (!session) {
    redirect("/login?from=/");
  }

  let user: AppSessionUser = {
    id: session.sub,
    email: session.email,
    name: session.name,
    role: session.role,
    ...(session.policeStationId ? { policeStationId: session.policeStationId } : {}),
  };

  try {
    user = await buildAppSessionUser(session);
  } catch {
    // Graceful fallback if database lookup fails
  }

  return (
    <AppShell user={user} fullBleed>
      <HomePageView user={user} />
    </AppShell>
  );
}
