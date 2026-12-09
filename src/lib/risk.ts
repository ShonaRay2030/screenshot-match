// Provisional weighted risk indicator. Not a measurement of contamination.
export type FactorKey = "D" | "W" | "I" | "P";
export const FACTORS: { key: FactorKey; weight: number; label: string; explain: string }[] = [
  { key: "D", weight: 0.3, label: "Water discharge-point exposure", explain: "Proximity to permitted wastewater discharge outfalls." },
  { key: "W", weight: 0.3, label: "Waterway / watershed exposure", explain: "Downstream position relative to receiving streams and rivers." },
  { key: "I", weight: 0.2, label: "Irrigation-water exposure", explain: "Likelihood that irrigation draws from exposed surface water." },
  { key: "P", weight: 0.2, label: "Nearby pollution-source exposure", explain: "Density of listed biosolids/septage land-application records within 5 km." },
];
export type FactorValues = Record<FactorKey, number | null>;

export const clamp100 = (v: number) => Math.max(0, Math.min(100, v));

/** P: records within 5 km, 10 or more records = 100 (provisional normalization). */
export const P_RADIUS_KM = 5;
export const P_SATURATION = 10;
export const normalizeP = (recordsNearby: number) => clamp100((recordsNearby / P_SATURATION) * 100);

/** Returns null unless every factor has real data — missing inputs are never guessed. */
export function computeRisk(v: FactorValues): number | null {
  let r = 0;
  for (const f of FACTORS) {
    const x = v[f.key];
    if (x === null) return null;
    r += f.weight * clamp100(x);
  }
  return Math.round(r * 10) / 10;
}

export function riskCategory(r: number) {
  return r < 33.3 ? "Lower" : r < 66.7 ? "Moderate" : "Higher";
}

export function haversineKm(a: [number, number], b: [number, number]) {
  const toR = Math.PI / 180, dLat = (b[1] - a[1]) * toR, dLng = (b[0] - a[0]) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * toR) * Math.cos(b[1] * toR) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
