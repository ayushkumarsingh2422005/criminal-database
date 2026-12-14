"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/feedback";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: fd.get("email"),
        password: fd.get("password"),
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Login failed");
      return;
    }

    const from = searchParams.get("from") || "/";
    router.push(from);
    router.refresh();
  }

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-gradient-to-b from-[var(--color-navy)] via-[var(--color-navy-soft)] to-[var(--color-primary)] p-4">
      <section className="w-full max-w-md overflow-hidden rounded-2xl border-t-4 border-t-[var(--color-accent)] bg-white p-8 shadow-2xl">
        <header className="mb-8 text-center">
          <Image
            src="/Jharkhand_Police_Logo_(India).svg.webp"
            alt="Jharkhand Police"
            width={72}
            height={72}
            unoptimized
            className="mx-auto mb-4 h-16 w-auto object-contain drop-shadow"
          />
          <h1 className="font-serif text-2xl font-extrabold text-[var(--color-navy)]">C.P. &amp; D.W.</h1>
          <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">
            Criminal Database · <span className="text-amber-600">Ramgarh Police</span>
          </p>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Admin-only access. Sign in to continue.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert tone="error">{error}</Alert>
          )}
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="admin@example.com"
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="admin123"
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        {/* <section className="mt-6 rounded-lg border border-[var(--color-border)] bg-slate-50 px-4 py-3 text-center text-xs text-[var(--color-muted)]">
          <p className="font-medium text-slate-700">Default superadmin</p>
          <p className="mt-1">
            Email: <span className="font-mono text-slate-800">admin@example.com</span>
          </p>
          <p>
            Password: <span className="font-mono text-slate-800">admin123</span>
          </p>
          <p className="mt-2">Passwords are case-sensitive.</p>
        </section> */}
      </section>
    </main>
  );
}
