"use client";
import { useEffect, useRef } from "react";
import type { Threat } from "./threatData";

export default function MapView({ threat }: { threat: Threat }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    const tryInit = () => {
      const L = (window as any).L;
      if (!L || !ref.current) {
        if (mounted) setTimeout(tryInit, 120);
        return;
      }
      if (!mounted || !ref.current) return;
      const map = L.map(ref.current!, { zoomControl: false, attributionControl: false }).setView([threat.lat, threat.lng], 5);
      mapRef.current = map;
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 18,
      }).addTo(map);
      const col = threat.type==="breach" ? "#ffffff" : threat.type==="infostealer" ? "#a8c5ff" : "#7aa6ff";
      const dot = L.divIcon({
        html: `<div style="width:14px;height:14px;border-radius:50%;background:${col};border:2px solid white;box-shadow:0 0 12px ${col}"></div>`,
        className: "", iconSize:[14,14], iconAnchor:[7,7]
      });
      L.marker([threat.lat, threat.lng], { icon: dot }).addTo(map).bindPopup(`<b>${threat.name}</b><br/>${threat.city}<br/>${threat.count.toLocaleString()} records`);
      L.circle([threat.lat, threat.lng], { radius: 400000, color: col, fillColor: col, fillOpacity: 0.08, weight: 1 }).addTo(map);
      setTimeout(()=>map.invalidateSize(), 120);
    };
    tryInit();
    return () => { mounted=false; if(mapRef.current){ try{ mapRef.current.remove(); }catch{} mapRef.current=null; } }
  }, [threat]);

  return <div ref={ref} style={{ width:"100%", height:260, borderRadius:12, overflow:"hidden", background:"#0a0a0a", border:"1px solid #232326" }} />;
}
