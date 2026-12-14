"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Alert, LoadingState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/Button";
import { CriminalDetailView } from "@/components/criminals/CriminalDetailView";
import { useAppSession } from "@/components/session/SessionProvider";
import type { CriminalRecord } from "@/lib/criminal-mapper";

export default function CriminalDetailPage() {
  const session = useAppSession();
  const params = useParams();
  const id = params.id as string;
  const [criminal, setCriminal] = useState<CriminalRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`/api/criminals/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) {
          setError(data.error);
          setCriminal(null);
        } else {
          setCriminal(data);
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load record");
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <LoadingState label="Loading record…" className="py-12" />
    );
  }

  if (error || !criminal) {
    return (
      <section className="space-y-4">
        <Alert tone="error">{error || "Record not found"}</Alert>
        <Button href="/search" variant="outline" size="sm">
          ← Back to Search
        </Button>
      </section>
    );
  }

  return <CriminalDetailView criminal={criminal} ioMode={session.role === "io"} />;
}
