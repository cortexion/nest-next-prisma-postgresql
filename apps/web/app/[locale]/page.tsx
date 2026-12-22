"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { api, type MapSummary } from "@/lib/api";
import { REGION_OPTIONS, type MapRegion } from "@/lib/regions";
import LocaleSwitcher from "@/components/LocaleSwitcher";

export default function HomePage() {
  const t = useTranslations("Home");
  const tRegions = useTranslations("Regions");
  const router = useRouter();

  const [maps, setMaps] = useState<MapSummary[]>([]);
  const [name, setName] = useState("");
  const [region, setRegion] = useState<MapRegion>("finland");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setError(null);
      const data = await api.listMaps();
      setMaps(data);
    } catch {
      setError(t("errorLoad"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;

    setCreating(true);
    setError(null);
    try {
      const created = await api.createMap(name.trim(), region);
      router.push(`/maps/${created.slug}`);
    } catch {
      setError(t("errorCreate"));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 to-zinc-100 dark:from-zinc-950 dark:to-black">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="mb-6 flex justify-end">
          <LocaleSwitcher />
        </div>

        <header className="mb-10">
          <p className="text-sm font-medium tracking-wide text-emerald-600 dark:text-emerald-400">
            {t("badge")}
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {t("title")}
          </h1>
          <p className="mt-3 text-zinc-600 dark:text-zinc-400">{t("subtitle")}</p>
        </header>

        <form
          onSubmit={onCreate}
          className="mb-10 space-y-3 rounded-2xl border border-zinc-200/80 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-zinc-800 dark:bg-zinc-900/70"
        >
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {t("newMapName")}
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("placeholder")}
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-zinc-900 outline-none ring-emerald-500/30 placeholder:text-zinc-400 focus:ring-4 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          />

          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            {t("region")}
          </label>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as MapRegion)}
            className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-zinc-900 outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
          >
            {REGION_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {tRegions(o.value)}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={creating || !name.trim()}
            className="w-full rounded-xl bg-zinc-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400 sm:w-auto"
          >
            {creating ? t("creating") : t("create")}
          </button>
        </form>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        <section className="space-y-3">
          {loading ? (
            <p className="text-zinc-500">{t("loading")}</p>
          ) : maps.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-12 text-center text-zinc-500 dark:border-zinc-700">
              {t("empty")}
            </div>
          ) : (
            maps.map((m) => (
              <Link
                key={m.id}
                href={`/maps/${m.slug}`}
                className="group flex items-center justify-between rounded-2xl border border-zinc-200/80 bg-white/80 px-5 py-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/70 dark:hover:border-emerald-700"
              >
                <div>
                  <h2 className="font-medium text-zinc-900 group-hover:text-emerald-700 dark:text-zinc-50 dark:group-hover:text-emerald-400">
                    {m.name}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-500">
                    {t("markersCount", { count: m._count?.markers ?? 0 })} ·{" "}
                    {m.slug}
                  </p>
                </div>
                <span className="text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600">
                  →
                </span>
              </Link>
            ))
          )}
        </section>
      </div>
    </div>
  );
}