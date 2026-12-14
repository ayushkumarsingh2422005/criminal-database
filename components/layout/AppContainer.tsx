import { ReactNode } from "react";

/** Shared max-width wrapper — use for header and page content so width stays consistent. */
export function AppContainer({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`mx-auto w-full max-w-[1920px] px-3 sm:px-4 lg:px-5 ${className}`}>
      {children}
    </section>
  );
}
