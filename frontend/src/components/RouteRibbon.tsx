import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useVelocity, useAnimationFrame } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";

// Signature homepage element (spec: animation #1).
// A winding SVG of the Saida→Beirut coastal highway. Cars follow the path
// continuously via getPointAtLength; their speed scales with scroll velocity.
const ROAD_D = "M 45 275 C 170 250, 195 150, 330 158 S 540 235, 655 160 S 800 62, 858 48";

const STOPS = [
  { frac: 0.0, key: "Saida", ar: "صيدا" },
  { frac: 0.36, key: "Khalde", ar: "خلدة" },
  { frac: 0.62, key: "Cola", ar: "الكولا" },
  { frac: 1.0, key: "Beirut", ar: "بيروت" },
];

function Car({
  pathRef,
  direction,
  offset,
  color,
  velocity,
}: {
  pathRef: React.RefObject<SVGPathElement>;
  direction: 1 | -1;
  offset: number;
  color: string;
  velocity: ReturnType<typeof useVelocity>;
}) {
  const ref = useRef<SVGGElement>(null);
  const progress = useRef(offset);

  useAnimationFrame((_, delta) => {
    const path = pathRef.current;
    const g = ref.current;
    if (!path || !g) return;
    const len = path.getTotalLength();
    // Base cruise speed + boost proportional to how fast the user scrolls.
    const boost = Math.min(Math.abs(velocity.get()) / 600, 6);
    progress.current = (progress.current + (delta / 1000) * 0.04 * (1 + boost)) % 1;
    const p = direction === 1 ? progress.current : 1 - progress.current;
    const pt = path.getPointAtLength(p * len);
    const ahead = path.getPointAtLength(Math.min(Math.max(p * len + direction * 2, 0), len));
    const angle = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
    g.setAttribute("transform", `translate(${pt.x},${pt.y}) rotate(${angle})`);
  });

  return (
    <g ref={ref}>
      <g transform="translate(-14,-7)">
        <rect x="0" y="2" width="28" height="9" rx="4" fill={color} />
        <rect x="7" y="-2" width="13" height="7" rx="3" fill={color} opacity="0.85" />
        <circle cx="7" cy="11.5" r="3" fill="#1C1C1E" />
        <circle cx="21" cy="11.5" r="3" fill="#1C1C1E" />
        <circle cx="7" cy="11.5" r="1.2" fill="#E8EDF2" />
        <circle cx="21" cy="11.5" r="1.2" fill="#E8EDF2" />
      </g>
    </g>
  );
}

export default function RouteRibbon() {
  const { lang } = useI18n();
  const pathRef = useRef<SVGPathElement>(null);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const [stopPoints, setStopPoints] = useState<{ x: number; y: number; key: string; ar: string }[]>([]);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;
    const len = path.getTotalLength();
    setStopPoints(
      STOPS.map((s) => {
        const pt = path.getPointAtLength(s.frac * len);
        return { x: pt.x, y: pt.y, key: s.key, ar: s.ar };
      })
    );
  }, []);

  return (
    <div className="w-full select-none" aria-hidden>
      <svg viewBox="0 0 900 320" className="w-full h-auto" fill="none">
        {/* Sea hint under the coastal road */}
        <motion.path
          d="M 30 300 C 200 285, 500 290, 880 270"
          stroke="#2563A8"
          strokeOpacity="0.25"
          strokeWidth="3"
          strokeDasharray="1 10"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 2, delay: 0.4 }}
        />

        {/* Road bed draws itself in on scroll into view */}
        <motion.path
          d={ROAD_D}
          stroke="#11301F"
          strokeWidth="18"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: "easeInOut" }}
        />
        {/* Dashed center line */}
        <motion.path
          ref={pathRef}
          d={ROAD_D}
          stroke="#F0A500"
          strokeWidth="2.5"
          strokeDasharray="10 12"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1.6, ease: "easeInOut", delay: 0.2 }}
        />

        {/* Stops */}
        {stopPoints.map((s, i) => (
          <motion.g
            key={s.key}
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 1.2 + i * 0.18, type: "spring", stiffness: 300, damping: 18 }}
          >
            <circle cx={s.x} cy={s.y} r="9" fill="#F5F0E8" stroke="#F0A500" strokeWidth="3" />
            <circle cx={s.x} cy={s.y} r="3.5" fill="#1A4731" />
            <text
              x={s.x}
              y={s.y - 20}
              textAnchor="middle"
              className="font-display"
              fontSize="16"
              fontWeight="700"
              fill="#F5F0E8"
            >
              {lang === "ar" ? s.ar : s.key}
            </text>
          </motion.g>
        ))}

        <Car pathRef={pathRef} direction={1} offset={0.05} color="#F0A500" velocity={velocity} />
        <Car pathRef={pathRef} direction={-1} offset={0.45} color="#E8EDF2" velocity={velocity} />
      </svg>
    </div>
  );
}
