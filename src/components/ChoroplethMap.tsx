// Browser-only: imports Leaflet. Load via React.lazy behind <ClientOnly>.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { binFor, CHOROPLETHS, type ChoroplethKind } from "@/lib/choropleth";
import type { LayerState } from "@/lib/beneficial-land-use";

export interface AreaPick { name: string; count: number; lat: number; lng: number }

export default function ChoroplethMap({ kind, onSelect, onLayerState }: { kind: ChoroplethKind; onSelect: (a: AreaPick) => void; onLayerState?: (s: LayerState) => void }) {
  const el = useRef<HTMLDivElement>(null);
  const cb = useRef(onSelect); cb.current = onSelect;
  const st = useRef(onLayerState); st.current = onLayerState;

  useEffect(() => {
    if (!el.current) return;
    const cfg = CHOROPLETHS[kind];
    const m = L.map(el.current, { maxBounds: [[38.5, -82.5], [43.5, -73]] }).setView([40.9, -77.7], 7);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap contributors; boundaries: US Census", maxZoom: 18, minZoom: 6 }).addTo(m);
    const abort = new AbortController();
    const styles = getComputedStyle(document.documentElement);
    const edge = styles.getPropertyValue("--earth").trim();
    st.current?.("loading");
    fetch(cfg.url, { signal: abort.signal }).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then((data: GeoJSON.FeatureCollection) => {
      if (abort.signal.aborted) return;
      L.geoJSON(data, {
        style: (f) => ({ color: edge, weight: 0.5, opacity: 0.6, fillColor: styles.getPropertyValue(binFor(cfg.bins, f?.properties?.count ?? 0).cssVar).trim(), fillOpacity: 0.75 }),
        onEachFeature: (f, layer) => {
          const name = `${cfg.namePrefix}${f.properties?.[cfg.nameKey]}${"nameSuffix" in cfg ? cfg.nameSuffix : ""}`;
          const count = Number(f.properties?.count ?? 0);
          const box = document.createElement("div");
          const h = document.createElement("strong"); h.textContent = name; box.append(h);
          const p = document.createElement("p"); p.textContent = `${count} beneficial land use ${count === 1 ? "record" : "records"}`; box.append(p);
          const n = document.createElement("p"); n.textContent = "Record count only — not a risk score or measured contamination."; box.append(n);
          layer.bindPopup(box);
          layer.on("click", (e: L.LeafletMouseEvent) => cb.current({ name, count, lat: e.latlng.lat, lng: e.latlng.lng }));
          layer.on("mouseover", () => (layer as L.Path).setStyle({ weight: 2, opacity: 1 }));
          layer.on("mouseout", () => (layer as L.Path).setStyle({ weight: 0.5, opacity: 0.6 }));
        },
      }).addTo(m);
      st.current?.("ready");
    }).catch(() => { if (!abort.signal.aborted) st.current?.("error"); });
    return () => { abort.abort(); m.remove(); };
  }, [kind]);

  return <div ref={el} className="h-full w-full" />;
}
