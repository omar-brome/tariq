import { useMemo } from "react";
import { motion } from "framer-motion";

// Confetti burst in brand colors — cedar green + saffron (spec: animation #5b).
const COLORS = ["#1A4731", "#F0A500", "#2A6B4A", "#FFC233", "#2563A8"];

export default function Confetti({ count = 48 }: { count?: number }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        delay: Math.random() * 0.35,
        duration: 1.6 + Math.random() * 1.2,
        size: 6 + Math.random() * 7,
        color: COLORS[i % COLORS.length],
        rotate: Math.random() * 720 - 360,
        drift: (Math.random() - 0.5) * 30,
        round: Math.random() > 0.6,
      })),
    [count]
  );

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {pieces.map((p) => (
        <motion.span
          key={p.id}
          initial={{ y: "-10%", x: 0, opacity: 1, rotate: 0 }}
          animate={{ y: "110vh", x: `${p.drift}vw`, opacity: [1, 1, 0.8, 0], rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: [0.2, 0.6, 0.7, 1] }}
          className="absolute top-0"
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.size * (p.round ? 1 : 0.45),
            backgroundColor: p.color,
            borderRadius: p.round ? "50%" : "2px",
          }}
        />
      ))}
    </div>
  );
}
