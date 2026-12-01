"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

type MapArea = {
  name: string;
  lat: number;
  lng: number;
  side: string;
  core?: boolean;
};

/** 服務區域地圖：標出各生活圈的大致位置，專營區域用較大的圓點。 */
export default function AreaMap({ areas }: { areas: MapArea[] }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let map: import("leaflet").Map | undefined;
    let cancelled = false;

    void import("leaflet").then(({ default: L }) => {
      if (cancelled || !box.current) return;
      // 手機上關掉單指拖曳，避免滑網頁時卡在地圖裡
      map = L.map(box.current, { scrollWheelZoom: false, dragging: !L.Browser.mobile, zoomSnap: 0.25 });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);
      map.fitBounds(L.latLngBounds(areas.map((a) => [a.lat, a.lng])), { paddingTopLeft: [100, 36], paddingBottomRight: [48, 36] });

      for (const area of areas) {
        L.circleMarker([area.lat, area.lng], {
          radius: area.core ? 10 : 7,
          color: "#fff",
          weight: 2,
          fillColor: area.core ? "#8a6a1f" : "#c7a24b",
          fillOpacity: 1
        })
          .bindTooltip(area.name, { permanent: true, direction: area.side as import("leaflet").Direction })
          .addTo(map);
      }
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [areas]);

  return <div aria-label="高雄服務區域地圖" className="area-map" ref={box} role="region" />;
}
