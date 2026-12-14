"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { AppSessionUser } from "@/lib/types";
import {
  IconSearchProfile,
  IconPendingVerification,
  IconActiveMonitoring,
  IconPillarSearch,
  IconPillarAnalysis,
  IconPillarMonitoring,
  IconPillarCoordination,
  IconPillarDetection,
} from "./HomeIcons";
import { Dashboard } from "./dashboard/Dashboard";

interface HomePageViewProps {
  user?: AppSessionUser | null;
}

export function HomePageView({ user }: HomePageViewProps) {
  const [spImageOpen, setSpImageOpen] = useState(false);

  useEffect(() => {
    if (!spImageOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSpImageOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [spImageOpen]);

  return (
    <div className="flex w-full flex-1 flex-col text-slate-800">
      {/* ────────────────── HERO BANNER ────────────────── */}
      <section className="relative w-full overflow-hidden bg-[#071728] text-white">
        {/* Background photo with gradient overlays */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/ramgarh-police-building.jpeg"
            alt="Ramgarh Police Station"
            fill
            priority
            unoptimized
            className="object-cover object-top opacity-70 brightness-100 contrast-110"
          />
          {/* Keep left readable for text; leave center/right lighter so building shows */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#071728]/95 via-[#071728]/45 to-[#071728]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#071728]/70 via-transparent to-transparent" />
        </div>

        <div className="relative z-10 mx-auto flex max-w-[1920px] flex-col items-center justify-between px-3 py-4 sm:px-4 md:flex-row md:py-6 lg:px-5">
          {/* Left Hero Content */}
          <div className="max-w-2xl text-left">
            <p className="text-xs font-medium tracking-wide text-slate-200 sm:text-sm">
              From Criminal Profiling to
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold uppercase tracking-tight text-white sm:text-3xl lg:text-[32px]">
              PROACTIVE POLICING
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#38bdf8] sm:text-base md:text-lg">
              Digital Criminal Monitoring Portal
            </p>

            <div className="mt-2 hidden max-w-xl border-l-2 border-sky-400/80 pl-3.5 sm:block">
              <p className="text-xs leading-relaxed text-slate-200 sm:text-sm sm:leading-relaxed">
                A secure digital platform for profiling, verification, monitoring and analysis of
                charge-sheeted criminals for effective crime prevention, faster detection and better
                inter-station coordination.
              </p>
            </div>
          </div>

          {/* Right Hero: SP / IPS Officer portrait */}
          <div className="mt-3 flex flex-shrink-0 flex-col items-center md:mt-0">
            <div className="relative">
              <div className="absolute -inset-2 rounded-2xl bg-sky-300/30 blur-xl" />
              <button
                type="button"
                onClick={() => setSpImageOpen(true)}
                aria-label="View full photograph of Superintendent of Police"
                className="group relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-[#1a3a5c] shadow-[0_12px_40px_rgba(0,0,0,0.35)] transition hover:border-amber-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Image
                  src="/images/ips.png"
                  alt="Superintendent of Police, Ramgarh"
                  width={280}
                  height={280}
                  priority
                  unoptimized
                  className="h-28 w-28 object-cover object-top brightness-110 contrast-105 transition group-hover:brightness-115 sm:h-32 sm:w-32 lg:h-36 lg:w-36"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/20 via-black/5 to-transparent px-3 pb-2.5 pt-8 text-center">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] sm:text-[11px]">
                    Superintendent of Police
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] sm:text-xs">
                    Ramgarh District
                  </p>
                </div>
                <span className="absolute right-2 top-2 rounded bg-black/50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white opacity-0 transition group-hover:opacity-100">
                  View
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SP full-image lightbox */}
      {spImageOpen ? (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 p-4 pt-16 backdrop-blur-sm sm:p-6 sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Superintendent of Police photograph"
          onClick={() => setSpImageOpen(false)}
        >
          <div
            className="relative max-h-[88vh] w-full max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative overflow-hidden rounded-xl border border-amber-300/60 bg-[#0b1a2c] shadow-2xl">
              <button
                type="button"
                onClick={() => setSpImageOpen(false)}
                aria-label="Close photograph"
                className="absolute right-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-amber-100"
              >
                <span aria-hidden="true">✕</span>
                Close
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/ips.png"
                alt="Superintendent of Police, Ramgarh — full photograph"
                className="mx-auto max-h-[78vh] w-auto max-w-full object-contain"
              />
              <div className="border-t border-white/10 px-4 py-2.5 text-center">
                <p className="text-xs font-extrabold uppercase tracking-wider text-amber-200">
                  Superintendent of Police
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-200">
                  Ramgarh District
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ────────────────── MAIN BODY CONTAINER ────────────────── */}
      <div className="mx-auto w-full max-w-[1920px] flex-1 px-3 py-4 sm:px-4 lg:px-5">
        {/* ── QUICK ACTION CARDS (whole card is the link) ── */}
        <section className="relative z-20 -mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/search"
            className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-[#0d3460] hover:shadow-md"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0d3460] text-white shadow">
              <IconSearchProfile className="h-6 w-6 text-white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold tracking-wide text-slate-900">CRIMINAL SEARCH</span>
              <span className="block truncate text-xs text-slate-500">Search &amp; view profiles and history</span>
            </span>
            <span aria-hidden className="text-lg text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0d3460]">→</span>
          </Link>

          <Link
            href="/verification?status=overdue"
            className="group flex items-center gap-3 rounded-xl border border-amber-200/80 bg-[#fffdf5] p-3 shadow-sm transition hover:border-[#b47b19] hover:shadow-md"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#b47b19] text-white shadow">
              <IconPendingVerification className="h-6 w-6 text-white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold tracking-wide text-amber-900">VERIFICATION PENDING</span>
              <span className="block truncate text-xs text-slate-500">People overdue for verification</span>
            </span>
            <span aria-hidden className="text-lg text-amber-400 transition group-hover:translate-x-0.5 group-hover:text-[#b47b19]">→</span>
          </Link>

          <Link
            href={user?.role === "io" ? "/search" : "/criminals"}
            className="group flex items-center gap-3 rounded-xl border border-emerald-200/80 bg-[#f7fdf9] p-3 shadow-sm transition hover:border-[#1b7a3e] hover:shadow-md"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1b7a3e] text-white shadow">
              <IconActiveMonitoring className="h-6 w-6 text-white" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold tracking-wide text-emerald-900">ACTIVE MONITORING</span>
              <span className="block truncate text-xs text-slate-500">Criminals under monitoring</span>
            </span>
            <span aria-hidden className="text-lg text-emerald-400 transition group-hover:translate-x-0.5 group-hover:text-[#1b7a3e]">→</span>
          </Link>
        </section>
        <Dashboard user={user} />
      </div>

      {/* ────────────────── 5-PILLAR FEATURE STRIP ────────────────── */}
      <section className="mt-4 w-full border-t border-slate-800 bg-[#081a30] py-3 text-white">
        <div className="mx-auto grid max-w-[1920px] grid-cols-2 gap-3 px-3 sm:px-4 md:grid-cols-5 lg:px-5">
          {/* Pillar 1 */}
          <div className="flex items-start gap-3">
            <IconPillarSearch className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">
                QUICK IDENTIFICATION
              </h4>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                Rapid identification of active criminals
              </p>
            </div>
          </div>

          {/* Pillar 2 */}
          <div className="flex items-start gap-3">
            <IconPillarAnalysis className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">
                CRIMINAL ANALYSIS
              </h4>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                Structured data for better investigation & analysis
              </p>
            </div>
          </div>

          {/* Pillar 3 */}
          <div className="flex items-start gap-3">
            <IconPillarMonitoring className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">
                CONTINUOUS MONITORING
              </h4>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                Regular verification & monitoring including bail released criminals
              </p>
            </div>
          </div>

          {/* Pillar 4 */}
          <div className="flex items-start gap-3">
            <IconPillarCoordination className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">
                INTER-STATION COORDINATION
              </h4>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                Better information sharing & coordination across PS
              </p>
            </div>
          </div>

          {/* Pillar 5 */}
          <div className="col-span-2 flex items-start gap-3 md:col-span-1">
            <IconPillarDetection className="mt-0.5 h-5 w-5 flex-shrink-0 text-sky-400" />
            <div>
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-white">
                FASTER DETECTION
              </h4>
              <p className="mt-0.5 text-[10px] leading-snug text-slate-300">
                Support for quick detection & effective investigation
              </p>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}
