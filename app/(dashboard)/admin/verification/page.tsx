"use client";

import { FormEvent, useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/layout/PageHeader";
import { LoadingState } from "@/components/ui/feedback";
import {
  MAX_VERIFICATION_INTERVAL_DAYS,
  parseIntervalDays,
  verificationIntervalLabel,
} from "@/lib/verification-intervals";

export default function VerificationSettingsPage() {
  const [intervals, setIntervals] = useState<number[]>([]);
  const [defaultDays, setDefaultDays] = useState(30);
  const [newDays, setNewDays] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/settings/verification")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.intervals)) setIntervals(data.intervals);
        if (data.defaultDays) setDefaultDays(data.defaultDays);
      })
      .catch(() => setError("Failed to load settings"))
      .finally(() => setLoading(false));
  }, []);

  function addInterval() {
    setError("");
    setMessage("");
    const days = parseIntervalDays(newDays);
    if (!days) {
      setError(`Enter a whole number of days between 1 and ${MAX_VERIFICATION_INTERVAL_DAYS}`);
      return;
    }
    if (intervals.includes(days)) {
      setError(`${days} days is already in the list`);
      return;
    }
    setIntervals((prev) => [...prev, days].sort((a, b) => a - b));
    setNewDays("");
  }

  function removeInterval(days: number) {
    setError("");
    setMessage("");
    if (days === defaultDays) {
      setError("This is the default interval. Pick another default before removing it.");
      return;
    }
    setIntervals((prev) => prev.filter((d) => d !== days));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/settings/verification", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intervals, defaultDays }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setIntervals(data.intervals);
      setDefaultDays(data.defaultDays);
      setMessage("Verification settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="w-full max-w-2xl space-y-4">
      <PageHeader
        title="Verification Settings"
        subtitle="Intervals officers can choose for a record, and the default for records that have none."
      />
      <Card
        title="Verification intervals"
        subtitle="सत्यापन अंतराल (दिनों में)"
      >
        {loading ? (
          <LoadingState />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
              {intervals.map((days) => (
                <li
                  key={days}
                  className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name="defaultInterval"
                      checked={defaultDays === days}
                      onChange={() => {
                        setDefaultDays(days);
                        setMessage("");
                      }}
                      className="h-4 w-4"
                    />
                    <span className="font-medium text-slate-900">
                      {verificationIntervalLabel(days)}
                    </span>
                    {defaultDays === days ? (
                      <span className="rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-xs font-semibold text-white">
                        Default
                      </span>
                    ) : null}
                  </label>
                  <button
                    type="button"
                    onClick={() => removeInterval(days)}
                    className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>

            <section className="flex items-end gap-2">
              <Input
                label="Add interval (days) / अंतराल जोड़ें"
                type="number"
                min={1}
                max={MAX_VERIFICATION_INTERVAL_DAYS}
                value={newDays}
                onChange={(e) => setNewDays(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addInterval();
                  }
                }}
                placeholder="e.g., 120"
              />
              <Button type="button" variant="secondary" onClick={addInterval}>
                Add
              </Button>
            </section>

            <p className="text-sm text-[var(--color-muted)]">
              The default applies to records with no interval of their own. A record becomes{" "}
              <strong>due soon</strong> in the last 7 days of its interval and{" "}
              <strong>overdue</strong> after it passes. Removing an interval does not change
              records already using it.
            </p>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            {message ? <p className="text-sm text-green-700">{message}</p> : null}
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save settings"}
            </Button>
          </form>
        )}
      </Card>
    </section>
  );
}
