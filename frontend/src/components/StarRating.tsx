import { useState } from "react";
import { motion } from "framer-motion";

interface Props {
  value: number;
  onChange?: (v: number) => void; // interactive when provided
  size?: number;
}

// Hovering ripples a scale "wave" through the stars (spec: animation #6).
export default function StarRating({ value, onChange, size = 16 }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const display = hovered !== null && onChange ? hovered : value;

  return (
    <div
      className="inline-flex items-center gap-0.5"
      onMouseLeave={() => setHovered(null)}
      role={onChange ? "radiogroup" : undefined}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = display >= i - 0.25;
        const half = !filled && display >= i - 0.75;
        return (
          <motion.button
            key={i}
            type="button"
            disabled={!onChange}
            onClick={() => onChange?.(i)}
            onMouseEnter={() => setHovered(i)}
            animate={
              hovered !== null && i <= hovered
                ? { scale: [1, 1.35, 1.1], transition: { delay: (i - 1) * 0.05, duration: 0.3 } }
                : { scale: 1 }
            }
            className={onChange ? "cursor-pointer" : "cursor-default"}
            style={{ width: size, height: size }}
            aria-label={`${i} stars`}
          >
            <svg viewBox="0 0 24 24" width={size} height={size}>
              <defs>
                <linearGradient id={`half-${i}`}>
                  <stop offset="50%" stopColor="#F0A500" />
                  <stop offset="50%" stopColor="#D8D2C6" />
                </linearGradient>
              </defs>
              <path
                d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"
                fill={filled ? "#F0A500" : half ? `url(#half-${i})` : "#D8D2C6"}
              />
            </svg>
          </motion.button>
        );
      })}
    </div>
  );
}
