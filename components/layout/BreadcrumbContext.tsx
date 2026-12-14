"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type Ctx = { label: string | null; setLabel: (label: string | null) => void };

const BreadcrumbContext = createContext<Ctx>({ label: null, setLabel: () => {} });

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [label, setLabel] = useState<string | null>(null);
  const value = useMemo(() => ({ label, setLabel }), [label]);
  return <BreadcrumbContext.Provider value={value}>{children}</BreadcrumbContext.Provider>;
}

/** Name the current dynamic page in the breadcrumb (e.g. a person's name). */
export function useBreadcrumbLabel(label: string | null | undefined) {
  const { setLabel } = useContext(BreadcrumbContext);
  useEffect(() => {
    setLabel(label?.trim() || null);
    return () => setLabel(null);
  }, [label, setLabel]);
}

export function useCurrentBreadcrumbLabel(): string | null {
  return useContext(BreadcrumbContext).label;
}
