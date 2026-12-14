"use client";

import { usePoliceStations } from "@/lib/hooks/use-lookups";
import type { AppSessionUser } from "@/lib/types";
import {
  AgeBlock,
  CrimeHeadsBlock,
  GeographyBlock,
  IoBlock,
  ThanaBlock,
  TotalsBlock,
  TransfersBlock,
  VerificationBlock,
  YearsBlock,
} from "./DashboardBlocks";

export function Dashboard({ user }: { user?: AppSessionUser | null }) {
  const { items: stations } = usePoliceStations({ all: true });
  const role = user?.role;
  const isIo = role === "io";
  const scope =
    role === "superadmin"
      ? "All police stations"
      : isIo
        ? "Only the people assigned to you"
        : user?.policeStationName
          ? `${user.policeStationName}: people at this address plus every case registered here`
          : "Your thana";

  return (
    <section className="mt-4 space-y-3" aria-label="Dashboard">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0f2e5a] sm:text-base">
            Dashboard
          </h2>
          <p className="text-xs text-slate-500">{scope}. Each block has its own filters.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        <TotalsBlock stations={stations} />
        <CrimeHeadsBlock stations={stations} />
        <AgeBlock stations={stations} />
        <VerificationBlock stations={stations} />
        <YearsBlock stations={stations} />
        <ThanaBlock />
        <GeographyBlock stations={stations} />
        {isIo ? null : <IoBlock stations={stations} />}
        {isIo ? null : <TransfersBlock isSuperAdmin={role === "superadmin"} />}
      </div>
    </section>
  );
}
