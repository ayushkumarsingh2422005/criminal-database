"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { IconCheck } from "@/components/ui/icons";
import type { CriminalRecord } from "@/lib/criminal-mapper";

type Fix = {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  capturedAt: string;
};

type LocationState =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "ready"; fix: Fix }
  | { status: "error"; message: string };

function locationErrorMessage(err: GeolocationPositionError): string {
  if (err.code === err.PERMISSION_DENIED) {
    return "Location permission was denied. Allow location for this site and try again.";
  }
  if (err.code === err.TIMEOUT) {
    return "Could not get your location in time. Move to an open area and try again.";
  }
  return "Your location is unavailable. Turn on GPS and try again.";
}

export function VerifyCriminalButton({
  criminalId,
  onVerified,
  variant = "inline",
}: {
  criminalId: string;
  onVerified?: (record: CriminalRecord) => void;
  variant?: "inline" | "fab";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [remark, setRemark] = useState("");
  const [location, setLocation] = useState<LocationState>({ status: "idle" });
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  function requestLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocation({
        status: "error",
        message: "This browser cannot read your location. Use the phone app instead.",
      });
      return;
    }
    setLocation({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setLocation({
          status: "ready",
          fix: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracyMeters: pos.coords.accuracy,
            capturedAt: new Date(pos.timestamp).toISOString(),
          },
        }),
      (err) => setLocation({ status: "error", message: locationErrorMessage(err) }),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  }

  function openModal() {
    setError("");
    setRemark("");
    clearPhoto();
    setModalOpen(true);
    requestLocation();
  }

  function closeModal() {
    setModalOpen(false);
    clearPhoto();
  }

  function clearPhoto() {
    setPhoto(null);
    setPhotoPreview("");
    if (cameraInput.current) cameraInput.current.value = "";
    if (fileInput.current) fileInput.current.value = "";
  }

  function onPhotoChosen(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  async function submitVerify() {
    if (location.status !== "ready") {
      setError("Wait for your location before verifying.");
      return;
    }
    const { fix } = location;
    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.append("verifiedAt", new Date().toISOString());
      if (remark.trim()) form.append("remark", remark.trim());
      form.append("latitude", String(fix.latitude));
      form.append("longitude", String(fix.longitude));
      form.append("accuracyMeters", String(fix.accuracyMeters));
      form.append("locationCapturedAt", fix.capturedAt);
      if (photo) form.append("photo", photo);

      const res = await fetch(`/api/criminals/${criminalId}/verify`, {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Verification failed");
      onVerified?.(data);
      closeModal();
      setRemark("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  }

  const modal = (
    <Modal
      open={modalOpen}
      onClose={closeModal}
      title="Verify criminal / अपराधी सत्यापित करें"
    >
      <section className="space-y-4">
        <section className="rounded-lg border border-[var(--color-border)] bg-slate-50 p-3 text-sm">
          <p className="font-medium text-slate-800">Location / स्थान (required)</p>
          {location.status === "locating" ? (
            <p className="mt-1 text-[var(--color-muted)]">Getting your location…</p>
          ) : null}
          {location.status === "ready" ? (
            <p className="mt-1 text-green-800">
              {location.fix.latitude.toFixed(6)}, {location.fix.longitude.toFixed(6)} (±
              {Math.round(location.fix.accuracyMeters)} m)
            </p>
          ) : null}
          {location.status === "error" ? (
            <p className="mt-1 text-red-700">{location.message}</p>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            disabled={location.status === "locating" || loading}
            onClick={requestLocation}
          >
            {location.status === "ready" ? "Refresh location" : "Get location"}
          </Button>
        </section>

        <section className="space-y-2">
          <p className="text-sm font-medium text-slate-800">Photo / फोटो (optional)</p>
          <input
            ref={cameraInput}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={onPhotoChosen}
          />
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={onPhotoChosen}
          />
          {photoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoPreview}
              alt="Verification photo preview"
              className="h-32 w-32 rounded-lg border border-[var(--color-border)] object-cover"
            />
          ) : null}
          <section className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => cameraInput.current?.click()}
            >
              Take photo
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => fileInput.current?.click()}
            >
              Choose from files
            </Button>
            {photo ? (
              <Button type="button" variant="outline" size="sm" onClick={clearPhoto}>
                Remove
              </Button>
            ) : null}
          </section>
        </section>

        <Input
          label="Remark (optional) / टिप्पणी"
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="Field verification notes..."
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <footer className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={loading || location.status !== "ready"}
            onClick={submitVerify}
          >
            {loading ? "Saving..." : "Confirm verify"}
          </Button>
        </footer>
      </section>
    </Modal>
  );

  if (variant === "fab") {
    return (
      <>
        <button
          type="button"
          aria-label="Verify now / अभी सत्यापित करें"
          title="Verify now / अभी सत्यापित करें"
          disabled={loading}
          onClick={openModal}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 py-3.5 text-white shadow-lg transition hover:bg-[var(--color-primary-dark)] hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <IconCheck className="h-5 w-5 shrink-0" />
          <span className="text-sm font-semibold">
            {loading ? "Saving..." : "Verify / सत्यापित"}
          </span>
        </button>
        {modal}
      </>
    );
  }

  return (
    <section className="space-y-2">
      <Button type="button" variant="primary" size="sm" disabled={loading} onClick={openModal}>
        {loading ? "Saving..." : "Verify now / अभी सत्यापित करें"}
      </Button>
      {modal}
    </section>
  );
}
