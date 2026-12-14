"use client";

import { useEffect, useState } from "react";
import {
  DEFAULT_VERIFICATION_DEFAULT_DAYS,
  DEFAULT_VERIFICATION_INTERVALS,
} from "@/lib/verification-intervals";

/** The admin-managed interval list and default, with safe fallbacks while loading. */
export function useVerificationSettings() {
  const [intervals, setIntervals] = useState<number[]>(DEFAULT_VERIFICATION_INTERVALS);
  const [defaultDays, setDefaultDays] = useState(DEFAULT_VERIFICATION_DEFAULT_DAYS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/settings/verification")
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data.intervals) && data.intervals.length > 0) {
          setIntervals(data.intervals);
        }
        if (data.defaultDays) setDefaultDays(data.defaultDays);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { intervals, defaultDays, loading };
}
