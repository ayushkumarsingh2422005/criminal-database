import type { ReactNode } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppFooter } from "@/components/layout/AppFooter";
import { AppContainer } from "@/components/layout/AppContainer";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { BreadcrumbProvider } from "@/components/layout/BreadcrumbContext";
import { SessionProvider } from "@/components/session/SessionProvider";
import type { AppSessionUser } from "@/lib/types";

/**
 * The one page frame used across the portal: header, breadcrumbs, content, footer.
 * `fullBleed` lets a page (the home page) supply its own full-width sections.
 */
export function AppShell({
  user,
  children,
  fullBleed = false,
}: {
  user: AppSessionUser;
  children: ReactNode;
  fullBleed?: boolean;
}) {
  return (
    <SessionProvider user={user}>
      <BreadcrumbProvider>
        <section className="flex min-h-full flex-1 flex-col">
          <AppHeader user={user} />
          {fullBleed ? (
            <main className="w-full flex-1">{children}</main>
          ) : (
            <main className="w-full flex-1 py-3 sm:py-4">
              <AppContainer>
                <Breadcrumbs role={user.role} />
                {children}
              </AppContainer>
            </main>
          )}
          <AppFooter />
        </section>
      </BreadcrumbProvider>
    </SessionProvider>
  );
}
