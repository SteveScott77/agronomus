import type { Field } from './types';

export type LatLng = [number, number];

/** Centroid of a polygon ring (simple vertex average — fine for small parcels). */
export function polygonCenter(points: LatLng[]): LatLng {
  const lat = points.reduce((s, p) => s + p[0], 0) / points.length;
  const lng = points.reduce((s, p) => s + p[1], 0) / points.length;
  return [lat, lng];
}

/** Representative point of a field: boundary centroid or stored lat/lng. */
export function fieldCenter(field: Field): LatLng | null {
  if (field.boundary && field.boundary.length >= 3) return polygonCenter(field.boundary);
  if (field.lat != null && field.lng != null) return [field.lat, field.lng];
  return null;
}

/** All coordinates of a field used for bounds computation. */
export function fieldPoints(field: Field): LatLng[] {
  if (field.boundary && field.boundary.length >= 3) return field.boundary;
  const c = fieldCenter(field);
  return c ? [c] : [];
}

/** Bounding box [[minLat, minLng], [maxLat, maxLng]] for a set of fields. */
export function fieldsBounds(fields: Field[]): [LatLng, LatLng] | null {
  const pts = fields.flatMap(fieldPoints);
  if (pts.length === 0) return null;
  let minLat = Infinity;
  let minLng = Infinity;
  let maxLat = -Infinity;
  let maxLng = -Infinity;
  for (const [lat, lng] of pts) {
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
  }
  return [
    [minLat, minLng],
    [maxLat, maxLng],
  ];
}

/**
 * Generates an irregular demo parcel polygon around a center point,
 * sized so its area roughly matches `sizeHa` hectares.
 */
export function demoPolygon(center: LatLng, sizeHa: number, seed: number): LatLng[] {
  const radiusM = Math.sqrt((sizeHa * 10_000) / Math.PI);
  const points: LatLng[] = [];
  const n = 6 + (seed % 3);
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * 2 * Math.PI;
    // deterministic jitter so the seed data is stable
    const jitter = 0.75 + 0.35 * Math.abs(Math.sin(seed * 12.9898 + i * 78.233));
    const r = radiusM * jitter;
    const dLat = (r * Math.cos(angle)) / 111_320;
    const dLng = (r * Math.sin(angle)) / (111_320 * Math.cos((center[0] * Math.PI) / 180));
    points.push([center[0] + dLat, center[1] + dLng]);
  }
  return points;
}
