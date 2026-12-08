import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
export type Point = [number, number];
export default function LocationMap({
  point,
  change,
  warning,
  label,
}: {
  point?: Point;
  change: (p: Point) => void;
  warning: string;
  label: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [failed, fail] = useState(false);
  const initial = useRef(point);
  useEffect(() => {
    let disposed = false,
      remove: (() => void) | undefined;
    import("leaflet")
      .then((L) => {
        if (disposed || !el.current) return;
        const map = L.map(el.current, {
          attributionControl: true,
          zoomControl: true,
        }).setView(
          initial.current || [41.3111, 69.2797],
          initial.current ? 17 : 12,
        );
        map.attributionControl.setPrefix(false);
        const tiles = L.tileLayer(
          "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
          {
            maxZoom: 19,
            attribution:
              '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
          },
        );
        tiles
          .on("tileerror", () => fail(true))
          .on("tileload", () => fail(false))
          .addTo(map);
        map.on("moveend", () => {
          const p = map.getCenter().wrap();
          change([p.lat, p.lng]);
        });
        map.on("click", (e) => map.panTo(e.latlng));
        const observer = new ResizeObserver(() =>
          map.invalidateSize({ pan: false }),
        );
        observer.observe(el.current);
        remove = () => {
          observer.disconnect();
          map.remove();
        };
      })
      .catch(() => fail(true));
    return () => {
      disposed = true;
      remove?.();
    };
  }, [change]);
  return (
    <>
      <div className="kc-mapbox">
        <div ref={el} aria-label={label} className="kc-map" />
        <i aria-hidden />
      </div>
      {failed && <p role="alert">{warning}</p>}
    </>
  );
}
