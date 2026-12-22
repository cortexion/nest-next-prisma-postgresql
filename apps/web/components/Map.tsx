"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DefaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

/** Centered on lat/lng — no margins, anchor = geometric center */
const GHOST_SIZE = 20;
const GhostIcon = L.divIcon({
  className: "",
  html: `<div style="
    width: ${GHOST_SIZE}px;
    height: ${GHOST_SIZE}px;
    box-sizing: border-box;
    border-radius: 50%;
    background: rgb(16 185 129 / 0.45);
    border: 2px solid rgb(5 150 105);
    pointer-events: none;
  "></div>`,
  iconSize: [GHOST_SIZE, GHOST_SIZE],
  iconAnchor: [GHOST_SIZE / 2, GHOST_SIZE / 2],
});

export type MapMarker = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

type MapProps = {
  markers: MapMarker[];
  center?: [number, number];
  zoom?: number;
  minZoom?: number;
  maxBounds?: [[number, number], [number, number]];
  className?: string;
  /** Ghost under pointer when true */
  placing?: boolean;
  onMapClick?: (lat: number, lng: number) => void;
};

function PlaceInteraction({
  placing,
  onMapClick,
}: {
  placing?: boolean;
  onMapClick?: (lat: number, lng: number) => void;
}) {
  const [ghost, setGhost] = useState<{ lat: number; lng: number } | null>(null);

  useMapEvents({
    mousemove(e) {
      if (!placing) {
        setGhost(null);
        return;
      }
      setGhost({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
    mouseout() {
      setGhost(null);
    },
    click(e) {
      if (!placing) return;
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    },
  });

  useEffect(() => {
    if (!placing) setGhost(null);
  }, [placing]);

  if (!placing || !ghost) return null;

  return (
    <Marker
      position={[ghost.lat, ghost.lng]}
      icon={GhostIcon}
      interactive={false}
      keyboard={false}
      zIndexOffset={1000}
    />
  );
}

export default function Map({
  markers,
  center = [64, 26],
  zoom = 5,
  minZoom = 5,
  maxBounds,
  className = "h-[520px] w-full rounded-2xl",
  placing = false,
  onMapClick,
}: MapProps) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      minZoom={minZoom}
      maxBounds={maxBounds}
      maxBoundsViscosity={maxBounds ? 1 : undefined}
      scrollWheelZoom
      className={className}
      style={placing ? { cursor: "crosshair" } : undefined}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <PlaceInteraction placing={placing} onMapClick={onMapClick} />

      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]}>
          <Popup>
            <span className="font-medium">{m.name}</span>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}