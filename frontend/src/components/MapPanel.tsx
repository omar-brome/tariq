import { useMemo } from "react";
import { motion } from "framer-motion";
import { Ride, Waypoint } from "../types";
import { useI18n } from "../i18n/I18nContext";

// Stylized Lebanon coast map — no API key needed (Mapbox can be swapped in
// later behind the same props). Projects real lat/lng onto the panel.
// Lebanon bounds, roughly: lat 33.05–34.7, lng 35.1–36.65
const LAT = { min: 33.1, max: 34.55 };
const LNG = { min: 34.95, max: 36.25 };

function project(lat: number, lng: number, w: number, h: number) {
  const x = ((lng - LNG.min) / (LNG.max - LNG.min)) * w;
  const y = h - ((lat - LAT.min) / (LAT.max - LAT.min)) * h;
  return { x, y };
}

// Rough Lebanese coastline for context (lat/lng pairs, north → south)
const COAST: [number, number][] = [
  [34.65, 36.0],
  [34.45, 35.83],
  [34.25, 35.66],
  [34.12, 35.65],
  [33.98, 35.62],
  [33.9, 35.48],
  [33.82, 35.49],
  [33.7, 35.43],
  [33.56, 35.37],
  [33.38, 35.3],
  [33.27, 35.2],
  [33.1, 35.13],
];

export default function MapPanel({
  rides,
  highlight,
  dropPin,
}: {
  rides: Ride[];
  highlight?: number; // ride id to emphasize
  dropPin?: Waypoint | null; // newly added waypoint bounces in (spec: animation #9)
}) {
  const { lang } = useI18n();
  const W = 360;
  const H = 520;

  const coastPath = useMemo(() => {
    const pts = COAST.map(([lat, lng]) => project(lat, lng, W, H));
    return pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  }, []);

  return (
    <div className="bg-gradient-to-b from-[#dce8f2] to-[#e9f0e9] rounded-2xl shadow-card overflow-hidden h-full min-h-[420px] relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        {/* Sea */}
        <rect x="0" y="0" width={W} height={H} fill="#2563A8" opacity="0.12" />
        {/* Land mass east of the coastline */}
        <path d={`${coastPath} L ${W} ${H} L ${W} 0 Z`} fill="#F5F0E8" />
        <path d={coastPath} stroke="#2563A8" strokeWidth="2.5" fill="none" strokeOpacity="0.5" />

        {/* Route polylines */}
        {rides.map((ride) => {
          const pts = ride.waypoints.map((w) => project(w.lat, w.lng, W, H));
          if (pts.length < 2) return null;
          const d = pts
            .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
            .join(" ");
          const hot = highlight === ride.id;
          return (
            <g key={ride.id}>
              <motion.path
                d={d}
                stroke={hot ? "#F0A500" : "#1A4731"}
                strokeWidth={hot ? 4 : 2}
                strokeOpacity={hot ? 1 : 0.35}
                fill="none"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: "easeInOut" }}
              />
              {hot &&
                pts.map((p, i) => (
                  <motion.circle
                    key={i}
                    cx={p.x}
                    cy={p.y}
                    r={i === 0 || i === pts.length - 1 ? 6 : 4}
                    fill={i === 0 ? "#1A4731" : i === pts.length - 1 ? "#F0A500" : "#fff"}
                    stroke="#1A4731"
                    strokeWidth="2"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2 + i * 0.12, type: "spring", stiffness: 400, damping: 15 }}
                  />
                ))}
            </g>
          );
        })}

        {/* Pin-drop with bounce for newly added waypoint */}
        {dropPin && (
          <motion.g
            key={`${dropPin.name}-${dropPin.lat}`}
            initial={{ y: -60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 12 }}
          >
            {(() => {
              const p = project(dropPin.lat, dropPin.lng, W, H);
              return (
                <g transform={`translate(${p.x},${p.y})`}>
                  <path
                    d="M0 0 C -9 -14 -9 -24 0 -26 C 9 -24 9 -14 0 0 Z"
                    fill="#F0A500"
                    stroke="#1A4731"
                    strokeWidth="1.5"
                  />
                  <circle cx="0" cy="-19" r="3.5" fill="#1A4731" />
                  <text x="0" y="14" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1A4731">
                    {lang === "ar" ? dropPin.name_ar : dropPin.name}
                  </text>
                </g>
              );
            })()}
          </motion.g>
        )}
      </svg>
      <div className="absolute bottom-2 start-2 text-[10px] text-charcoal/40 bg-white/70 rounded px-2 py-0.5">
        Lebanon · stylized map
      </div>
    </div>
  );
}
