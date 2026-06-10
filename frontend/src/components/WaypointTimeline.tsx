import { motion } from "framer-motion";
import { Ride } from "../types";
import { useI18n } from "../i18n/I18nContext";
import { formatTime } from "../lib/format";

// Vertical animated line connecting pickup points (spec, ride detail page).
export default function WaypointTimeline({ ride }: { ride: Ride }) {
  const { lang, t } = useI18n();
  const departure = new Date(ride.departure_time).getTime();
  const delayFor = (name: string) =>
    ride.traffic_delays.find((d) => name.toLowerCase().includes(d.point.toLowerCase()));

  return (
    <ol className="relative ms-2">
      {/* The connecting line draws itself top→bottom */}
      <motion.span
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: "easeOut" }}
        className="absolute start-[5px] top-2 bottom-2 w-0.5 bg-cedar/30 origin-top"
      />
      {ride.waypoints.map((w, i) => {
        const isFirst = i === 0;
        const isLast = i === ride.waypoints.length - 1;
        const eta = new Date(departure + w.offset_min * 60000).toISOString();
        const delay = delayFor(w.name);
        return (
          <motion.li
            key={`${w.name}-${i}`}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 + i * 0.12 }}
            className="relative ps-7 pb-5 last:pb-0"
          >
            <span
              className={`absolute start-0 top-1 w-3 h-3 rounded-full border-2 ${
                isFirst
                  ? "bg-cedar border-cedar"
                  : isLast
                    ? "bg-saffron border-saffron"
                    : "bg-white border-cedar/50"
              }`}
            />
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className={`text-sm ${isFirst || isLast ? "font-bold" : "font-medium"}`}>
                {lang === "ar" ? w.name_ar : w.name}
              </span>
              <span className="text-xs text-charcoal/50">{formatTime(eta, lang)}</span>
              {delay && (
                <span className="text-[11px] bg-saffron/15 text-charcoal/80 px-1.5 py-0.5 rounded">
                  ⚠ +{delay.minutes} {t("min_short")}
                </span>
              )}
            </div>
            {isFirst && ride.pickup_landmark && (
              <div className="text-xs text-charcoal/50 mt-0.5">
                📍 {t("pickup_at")}: {ride.pickup_landmark}
              </div>
            )}
          </motion.li>
        );
      })}
    </ol>
  );
}
