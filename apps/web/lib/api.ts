const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api";
import type { MapRegion } from "./regions";

export type MapSummary = {
  id: string;
  name: string;
  slug: string;
  region?: MapRegion;
  createdAt: string;
  _count?: { markers: number };
};

export type Marker = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  canModify?: boolean;
};

export type MapDetail = {
  id: string;
  name: string;
  slug: string;
  region: MapRegion;
  createdAt: string;
  markers: Marker[];
  enableDeletion?: boolean;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }

  // DELETE may return empty body
  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export const api = {
  listMaps: () => request<MapSummary[]>("/maps"),

  getMap: (slug: string) => request<MapDetail>(`/maps/${slug}`),

  createMap: (name: string, region: MapRegion = "finland") =>
    request<MapSummary>("/maps", {
      method: "POST",
      body: JSON.stringify({ name, region }),
    }),

  addMarker: (
    slug: string,
    data: { name: string; lat: number; lng: number },
  ) =>
    request<Marker>(`/maps/${slug}/markers`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteMap: (slug: string) =>
    request<{ ok: boolean }>(`/maps/${slug}`, {
      method: "DELETE",
    }),

  deleteMarker: (slug: string, markerId: string) =>
    request<{ ok: boolean }>(`/maps/${slug}/markers/${markerId}`, {
      method: "DELETE",
    }),

  updateMarker: (
    slug: string,
    markerId: string,
    data: { name: string; lat?: number; lng?: number },
  ) =>
    request<Marker>(`/maps/${slug}/markers/${markerId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};