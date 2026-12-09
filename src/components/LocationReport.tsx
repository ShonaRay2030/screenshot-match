import { useEffect, useState } from "react";
import { inPA } from "@/lib/data";
import { loadLandUses, type LandUseFeature } from "@/lib/beneficial-land-use";
import { computeRisk, FACTORS, haversineKm, normalizeP, P_RADIUS_KM, P_SATURATION, riskCategory, type FactorValues } from "@/lib/risk";
import { StatusPill } from "./Layout";

let cache: Promise<LandUseFeature[]> | null = null;
const getRecords = () => (cache ??= loadLandUses(new AbortController().signal).then((d) => d.features).catch((e) => { cache = null; throw e; }));

/** Result panel for a selected location. Score appears only when all four factors have real data. */
export function LocationReport({ lat, lng, label }: { lat: number; lng: number; label?: string }) {
  const outside = !inPA(lat, lng);
  const [nearby, setNearby] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true; setNearby(null); setFailed(false);
    getRecords().then((fs) => { if (live) setNearby(fs.filter((f) => haversineKm([lng, lat], f.geometry.coordinates) <= P_RADIUS_KM).length); })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [lat, lng]);

  const values: FactorValues = { D: null, W: null, I: null, P: outside || nearby === null ? null : normalizeP(nearby) };
  const score = computeRisk(values);
  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Selected location</p>
        <p className="font-semibold">{label ?? "Map selection"}</p>
        <p className="text-sm text-muted-foreground">{lat.toFixed(4)}, {lng.toFixed(4)}</p>
      </div>
      {outside && <p className="rounded-md bg-warning p-2 text-sm text-warning-foreground">This point is outside Pennsylvania. The tool only covers PA.</p>}
      <div className="rounded-lg bg-muted p-3">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Estimated risk indicator</p>
        {score === null ? (
          <>
            <div className="mt-1 flex flex-wrap gap-2"><StatusPill status="Insufficient Data" /></div>
            <p className="mt-2 text-sm text-muted-foreground">No overall score yet: {FACTORS.filter((f) => values[f.key] === null).length} of 4 factors have no connected data. Missing inputs are never guessed.</p>
          </>
        ) : (
          <p className="mt-1 text-2xl font-semibold">{score} / 100 · {riskCategory(score)}</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">R = 0.30·D + 0.30·W + 0.20·I + 0.20·P, each factor on 0–100. An estimate, not a measurement of microplastic contamination.</p>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold">Contributing factors</p>
        <ul className="space-y-2">
          {FACTORS.map((f) => {
            const v = values[f.key];
            return (
              <li key={f.key} className="rounded-md border p-2.5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium">{f.key} · {f.label} <span className="font-normal text-muted-foreground">(weight {f.weight.toFixed(2)})</span></span>
                  <span className="shrink-0 text-xs font-semibold">{v === null ? <span className="text-muted-foreground">Data unavailable</span> : `${Math.round(v)} / 100`}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{f.explain}</p>
                {f.key === "P" && !outside && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {failed ? "Records could not load." : nearby === null ? "Counting nearby records…" : `${nearby} listed records within ${P_RADIUS_KM} km; ${P_SATURATION}+ records = 100. Source: PA DEP, October 2026. A listed record does not confirm application or contamination.`}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
