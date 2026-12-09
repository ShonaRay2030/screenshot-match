import zipAsset from "@/assets/pa-zip-counts.asset.json";
import countyAsset from "@/assets/pa-county-counts.asset.json";

export interface Bin { min: number; max: number; label: string; cssVar: string; dotClass: string }
const C = ["--choro-0", "--choro-1", "--choro-2", "--choro-3", "--choro-4"];
const D = ["bg-choro-0", "bg-choro-1", "bg-choro-2", "bg-choro-3", "bg-choro-4"];
const mk = (r: [number, number, string][]): Bin[] => r.map(([min, max, label], i) => ({ min, max, label, cssVar: C[i]!, dotClass: D[i]! }));

export const CHOROPLETHS = {
  zip: { url: zipAsset.url, nameKey: "zip", namePrefix: "ZIP ", aggregation: "ZIP code (Census ZCTA 2010)", bins: mk([[0, 0, "0"], [1, 1, "1"], [2, 3, "2–3"], [4, 8, "4–8"], [9, Infinity, "9+"]]) },
  county: { url: countyAsset.url, nameKey: "county", namePrefix: "", nameSuffix: " County", aggregation: "County (Census)", bins: mk([[0, 0, "0"], [1, 5, "1–5"], [6, 20, "6–20"], [21, 60, "21–60"], [61, Infinity, "61+"]]) },
} as const;
export type ChoroplethKind = keyof typeof CHOROPLETHS;

export function binFor(bins: readonly Bin[], count: number): Bin {
  return bins.find((b) => count >= b.min && count <= b.max) ?? bins[0]!;
}
