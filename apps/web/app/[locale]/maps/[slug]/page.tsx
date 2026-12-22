"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { api, type MapDetail, type Marker } from "@/lib/api";
import {
  REGION_BOUNDS,
  REGION_CENTER,
  REGION_ZOOM,
  type MapRegion,
} from "@/lib/regions";
import LocaleSwitcher from "@/components/LocaleSwitcher";

const Map = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[520px] items-center justify-center rounded-2xl bg-zinc-100 text-zinc-500 dark:bg-zinc-900">
      …
    </div>
  ),
});

function MapDetailPageContent() {
  const t = useTranslations("MapDetail");
  const params = useParams<{ slug: string; locale: string }>();
  const router = useRouter();
  const slug = params.slug;

  const [map, setMap] = useState<MapDetail | null>(null);
  const [markers, setMarkers] = useState<Marker[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [markerName, setMarkerName] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingMap, setDeletingMap] = useState(false);
  const [deletingMarkerId, setDeletingMarkerId] = useState<string | null>(null);
  const [editingMarkerId, setEditingMarkerId] = useState<string | null>(null);
  const [editingMarkerName, setEditingMarkerName] = useState("");
  const [savingMarkerEdit, setSavingMarkerEdit] = useState(false);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try {
        const data = await api.getMap(slug);
        setMap(data);
        setMarkers(data.markers);
      } catch {
        setError(t("notFound"));
      }
    })();
  }, [slug, t]);

  const center = useMemo<[number, number]>(() => {
    if (markers.length === 0) return [20, 0];
    const lat = markers.reduce((s, m) => s + m.lat, 0) / markers.length;
    const lng = markers.reduce((s, m) => s + m.lng, 0) / markers.length;
    return [lat, lng];
  }, [markers]);

  async function saveMarker(e: React.FormEvent) {
    e.preventDefault();
    if (!pending || !markerName.trim() || !slug) return;
    setSaving(true);
    try {
      const created = await api.addMarker(slug, {
        name: markerName.trim(),
        lat: pending.lat,
        lng: pending.lng,
      });
      setMarkers((prev) => [...prev, created]);
      setPending(null);
      setMarkerName("");
    } catch {
      setError(t("errorSaveMarker"));
    } finally {
      setSaving(false);
    }
  }

  async function onDeleteMap() {
    if (!slug || !map?.enableDeletion) return;
    if (!confirm(t("deleteMapConfirm", { name: map.name }))) return;
    setDeletingMap(true);
    try {
      await api.deleteMap(slug);
      router.push("/");
    } catch {
      setError(t("errorDeleteMap"));
      setDeletingMap(false);
    }
  }

  async function onDeleteMarker(markerId: string, name: string) {
    if (!slug) return;
    const marker = markers.find((item) => item.id === markerId);
    if (!marker?.canModify) return;
    if (!confirm(t("deleteMarkerConfirm", { name }))) return;
    setDeletingMarkerId(markerId);
    try {
      await api.deleteMarker(slug, markerId);
      setMarkers((prev) => prev.filter((m) => m.id !== markerId));
    } catch {
      setError(t("errorDeleteMarker"));
    } finally {
      setDeletingMarkerId(null);
    }
  }

  function startEditingMarker(marker: Marker) {
    setEditingMarkerId(marker.id);
    setEditingMarkerName(marker.name);
  }

  async function saveMarkerEdit(markerId: string) {
    if (!slug || !editingMarkerName.trim()) return;
    setSavingMarkerEdit(true);
    try {
      const updated = await api.updateMarker(slug, markerId, {
        name: editingMarkerName.trim(),
      });
      setMarkers((prev) =>
        prev.map((marker) => (marker.id === markerId ? updated : marker)),
      );
      setEditingMarkerId(null);
      setEditingMarkerName("");
    } catch {
      setError(t("errorEditMarker"));
    } finally {
      setSavingMarkerEdit(false);
    }
  }

  if (error && !map) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
        <div className="text-center">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <Link href="/" className="mt-4 inline-block text-emerald-600">
            ← {t("back")}
          </Link>
        </div>
      </div>
    );
  }

  if (!map) {
    return (
      <div className="flex min-h-screen items-center justify-center text-zinc-500">
        {t("loading")}
      </div>
    );
  }

  const canDeleteMap = map.enableDeletion === true;
  const region = (map.region ?? "finland") as MapRegion;

  const mapMarkers = pending
    ? [
        ...markers,
        {
          id: "pending",
          name: markerName || "…",
          lat: pending.lat,
          lng: pending.lng,
        },
      ]
    : markers;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-black">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="text-sm text-zinc-500 transition hover:text-emerald-600"
          >
            ← {t("back")}
          </Link>
          <LocaleSwitcher />
        </div>

        <header className="mt-4 mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              {map.name}
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              {t("markersCount", { count: markers.length })} · {t("shareCode")}{" "}
              <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 dark:bg-zinc-800">
                {map.slug}
              </code>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-zinc-500">{t("clickHint")}</p>
            {canDeleteMap && (
              <button
                type="button"
                onClick={onDeleteMap}
                disabled={deletingMap}
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300 dark:hover:bg-red-950"
              >
                {deletingMap ? t("deletingMap") : t("deleteMap")}
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-zinc-200 shadow-sm dark:border-zinc-800">
          <Map
            markers={mapMarkers}
            placing={!pending}
            center={markers.length ? center : REGION_CENTER[region]}
            zoom={markers.length ? 6 : REGION_ZOOM[region]}
            minZoom={REGION_ZOOM[region]}
            maxBounds={REGION_BOUNDS[region]}
            onMapClick={(lat, lng) => {
              setPending({ lat, lng });
              setMarkerName("");
            }}
          />
        </div>

        {pending && (
          <form
            onSubmit={saveMarker}
            className="mt-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900 dark:bg-zinc-900"
          >
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {t("newMarkerAt")}{" "}
              <span className="font-mono text-zinc-900 dark:text-zinc-100">
                {pending.lat.toFixed(5)}, {pending.lng.toFixed(5)}
              </span>
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row">
              <input
                autoFocus
                value={markerName}
                onChange={(e) => setMarkerName(e.target.value)}
                placeholder={t("placeName")}
                className="flex-1 rounded-xl border border-zinc-200 bg-white px-4 py-3 outline-none ring-emerald-500/30 focus:ring-4 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
              />
              <button
                type="submit"
                disabled={saving || !markerName.trim()}
                className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {saving ? t("saving") : t("saveMarker")}
              </button>
              <button
                type="button"
                onClick={() => setPending(null)}
                className="rounded-xl border border-zinc-200 px-5 py-3 text-sm dark:border-zinc-700"
              >
                {t("cancel")}
              </button>
            </div>
          </form>
        )}

        {markers.length > 0 && (
          <ul className="mt-8 grid gap-2 sm:grid-cols-2">
            {markers.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white/80 px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-900/70"
              >
                <div>
                  <span className="font-medium text-zinc-900 dark:text-zinc-50">
                    {m.name}
                  </span>
                  <span className="ml-2 text-zinc-500">
                    {m.lat.toFixed(4)}, {m.lng.toFixed(4)}
                  </span>
                </div>
                {m.canModify && (
                  <div className="flex shrink-0 gap-1">
                    {editingMarkerId === m.id ? (
                      <>
                        <input
                          autoFocus
                          value={editingMarkerName}
                          onChange={(event) =>
                            setEditingMarkerName(event.target.value)
                          }
                          className="w-32 rounded-lg border border-zinc-200 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-950"
                        />
                        <button
                          type="button"
                          onClick={() => saveMarkerEdit(m.id)}
                          disabled={
                            savingMarkerEdit || !editingMarkerName.trim()
                          }
                          className="rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50 dark:text-emerald-400"
                        >
                          {savingMarkerEdit ? "…" : t("save")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMarkerId(null)}
                          className="rounded-lg px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400"
                        >
                          {t("cancel")}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditingMarker(m)}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                      >
                        {t("editMarker")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteMarker(m.id, m.name)}
                      disabled={deletingMarkerId === m.id}
                      className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      {deletingMarkerId === m.id ? "…" : t("deleteMarker")}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function MapDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-zinc-500">
          …
        </div>
      }
    >
      <MapDetailPageContent />
    </Suspense>
  );
}