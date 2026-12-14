"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { CriminalTable } from "@/components/criminals/CriminalTable";
import { CriminalForm } from "@/components/criminals/CriminalForm";
import { PageHeader } from "@/components/layout/PageHeader";
import type { CriminalRecord } from "@/lib/criminal-mapper";
import { useAppSession } from "@/components/session/SessionProvider";
import { canManageCriminalRecord } from "@/lib/criminal-access-shared";
import {
  recordTypeSelectOptions,
} from "@/lib/record-type";

export default function CriminalManagementPage() {
  const session = useAppSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isScopedAdmin = session.role === "admin" && !!session.policeStationId;

  const canManageRecord = (c: CriminalRecord) =>
    canManageCriminalRecord(session.role, session.policeStationId, c);

  useEffect(() => {
    if (session.role === "io") router.replace("/search");
  }, [session.role, router]);

  const editId = searchParams.get("edit");

  const [items, setItems] = useState<CriminalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CriminalRecord | null>(null);
  const [typeFilter, setTypeFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "100" });
    if (typeFilter !== "all") params.set("recordType", typeFilter);
    const res = await fetch(`/api/criminals?${params}`);
    const data = await res.json();
    setItems(data.items ?? []);
    setLoading(false);
  }, [typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!editId) return;
    fetch(`/api/criminals/${editId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.error) {
          setEditing(data);
          setFormOpen(true);
        }
      });
  }, [editId]);

  // "+ Add criminal record" in the header's quick actions links here with ?add=1.
  const addRequested = searchParams.get("add");
  useEffect(() => {
    if (!addRequested) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditing(null);
    setFormOpen(true);
    router.replace("/criminals");
  }, [addRequested, router]);

  async function handleSave(data: Record<string, unknown>) {
    const url = editing ? `/api/criminals/${editing.id}` : "/api/criminals";
    const method = editing ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error ?? "Save failed");
    setFormOpen(false);
    setEditing(null);
    if (editId) router.replace("/criminals");
    await load();
  }

  async function handleDelete(c: CriminalRecord) {
    if (!confirm(`Delete record for ${c.name}?`)) return;
    const res = await fetch(`/api/criminals/${c.id}`, { method: "DELETE" });
    if (res.ok) await load();
  }

  const formTitle = useMemo(() => {
    if (!editing) return "Add Criminal / नया जोड़ें";
    return "Edit Criminal / अपराधी संपादित करें";
  }, [editing]);

  return (
    <section className="w-full space-y-6">
      <PageHeader
        title="Criminal Management"
        subtitle={
          isScopedAdmin
            ? `${session.policeStationName ?? "Your thana"} manages people whose address is here. A case also shows at every thana named on that case — those thanas can only view it.`
            : session.role === "superadmin"
              ? "अपराधी प्रबंधन — Dagi is a subset of Criminal"
              : "अपराधी प्रबंधन — all Dagis are Criminals; not all Criminals are Dagis"
        }
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            + Add Record
          </Button>
        }
      />

      <Card
        title={isScopedAdmin ? "Records at your thana" : "All Criminal Records"}
        subtitle={
          isScopedAdmin
            ? "Address records you manage, and cases registered at your thana"
            : "Dagi = subset of Criminal"
        }
      >
        <div className="mb-4 max-w-xs">
          <Select
            label="Dagi filter / दागी फ़िल्टर"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={recordTypeSelectOptions()}
          />
        </div>
        <CriminalTable
          items={items}
          loading={loading}
          showActions
          linkToDetail
          canManageRecord={canManageRecord}
          onEdit={(c) => {
            setEditing(c);
            setFormOpen(true);
          }}
          onDelete={handleDelete}
        />
      </Card>

      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={formTitle}
        size="xl"
      >
        <CriminalForm
          initial={editing ?? undefined}
          onSubmit={handleSave}
          onCancel={() => {
            setFormOpen(false);
            setEditing(null);
          }}
        />
      </Modal>
    </section>
  );
}
