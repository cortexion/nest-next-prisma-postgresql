export type MapRegion =
  | "finland"
  | "nordic"
  | "usa"
  | "australia-nz";

export const REGION_OPTIONS: { value: MapRegion; label: string }[] = [
  { value: "finland", label: "Finland" },
  { value: "nordic", label: "Nordic countries" },
  { value: "usa", label: "USA" },
  { value: "australia-nz", label: "Australia and New Zealand" },
];

/** Leaflet maxBounds: [[south, west], [north, east]] */
export const REGION_BOUNDS: Record<
  MapRegion,
  [[number, number], [number, number]]
> = {
  finland: [
    [59.3, 19.0],
    [70.1, 31.6],
  ],
  nordic: [
    [54.5, 4.0],
    [71.2, 32.0],
  ],
  usa: [
    [24.5, -125.0],
    [49.5, -66.9],
  ],
  "australia-nz": [
    [-47.3, 112.9],
    [-10.0, 179.0],
  ],
};

export const REGION_CENTER: Record<MapRegion, [number, number]> = {
  finland: [64.0, 26.0],
  nordic: [63.0, 15.0],
  usa: [39.8, -98.5],
  "australia-nz": [-29.0, 145.0],
};

export const REGION_ZOOM: Record<MapRegion, number> = {
  finland: 5,
  nordic: 4,
  usa: 4,
  "australia-nz": 3,
};