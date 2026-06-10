import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Ride } from "../types";
import { useI18n } from "../i18n/I18nContext";
import { formatTime } from "../lib/format";
import StarRating from "./StarRating";
import PriceTag from "./PriceTag";
import VerifiedBadges from "./VerifiedBadges";

// Search-result card. Parent wraps a stagger container; each card uses the
// itemVariants below for the translateY(20px)+fade entrance (spec: animation #2).
export const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.21, 0.65, 0.36, 1] } },
};

function SeatDots({ ride }: { ride: Ride }) {
  // Mini seat map: seats fade in one by one (spec).
  return (
    <div className="flex gap-1">
      {Array.from({ length: ride.total_seats }).map((_, i) => {
        const taken = ride.seats_taken.includes(i);
        return (
          <motion.span
            key={i}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className={`w-4 h-4 rounded-[5px] border ${
              taken ? "bg-charcoal/15 border-charcoal/20" : "bg-cedar/15 border-cedar"
            }`}
            title={taken ? "taken" : "free"}
          />
        );
      })}
    </div>
  );
}

export default function RideCard({ ride }: { ride: Ride }) {
  const { t, lang } = useI18n();
  const mid = ride.waypoints.slice(1, -1).map((w) => (lang === "ar" ? w.name_ar : w.name));
  const totalDelay = ride.traffic_delays.reduce((s, d) => s + d.minutes, 0);

  return (
    <motion.div variants={cardVariants} whileHover={{ y: -3 }} className="group">
      <Link
        to={`/rides/${ride.id}`}
        className="block bg-white rounded-2xl shadow-card group-hover:shadow-card-hover transition-shadow p-4 md:p-5"
      >
        <div className="flex items-start justify-between gap-4">
          {/* Driver */}
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={ride.driver.profile_pic}
              alt={ride.driver.name}
              className="w-12 h-12 rounded-full object-cover ring-2 ring-mist"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-sm truncate">{ride.driver.name}</span>
                <VerifiedBadges user={ride.driver} compact />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-charcoal/60">
                <StarRating value={ride.driver.rating} size={12} />
                <span>{ride.driver.rating.toFixed(1)}</span>
                <span>·</span>
                <span>
                  {ride.driver.rides_count} {t("total_rides")}
                </span>
              </div>
              {ride.driver.car_model && (
                <div className="text-[11px] text-charcoal/45 truncate">
                  {ride.driver.car_model}
                  {ride.driver.car_color ? `, ${ride.driver.car_color}` : ""}
                </div>
              )}
            </div>
          </div>
          <PriceTag usd={ride.price_usd} lbp={ride.price_lbp} />
        </div>

        {/* Route line */}
        <div className="mt-4 flex items-center gap-2 text-sm font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-cedar shrink-0" />
          <span>{ride.from_location}</span>
          <span className="flex-1 border-t-2 border-dotted border-charcoal/20 relative top-px min-w-4" />
          {mid.length > 0 && (
            <>
              <span className="text-xs text-charcoal/45 truncate max-w-[40%]">
                {mid.join(" · ")}
              </span>
              <span className="flex-1 border-t-2 border-dotted border-charcoal/20 relative top-px min-w-4" />
            </>
          )}
          <span className="w-2.5 h-2.5 rounded-full bg-saffron shrink-0" />
          <span>{ride.to_location}</span>
        </div>

        {/* Times + meta */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-charcoal/70">
          <span className="font-semibold text-charcoal">
            {formatTime(ride.departure_time, lang)}
            <span className="mx-1 text-charcoal/40">→</span>
            {formatTime(ride.estimated_arrival, lang)}
          </span>
          <SeatDots ride={ride} />
          <span>
            {ride.available_seats} {ride.available_seats === 1 ? t("seat_left") : t("seats_left")}
          </span>
          {ride.preferences.ac && (
            <span className="bg-coastal/10 text-coastal px-2 py-0.5 rounded-full font-medium">
              ❄ {t("pref_ac")}
            </span>
          )}
          {!ride.preferences.smoking && (
            <span className="bg-mist px-2 py-0.5 rounded-full">🚭 {t("pref_no_smoking")}</span>
          )}
          {ride.preferences.gender_preference === "women_only" && (
            <span className="bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full font-medium">
              {t("pref_women_only")}
            </span>
          )}
          <span
            className={`ms-auto px-2.5 py-1 rounded-full font-bold ${
              ride.instant_book ? "bg-cedar text-limestone" : "bg-saffron/20 text-charcoal"
            }`}
          >
            {ride.instant_book ? `⚡ ${t("instant_book")}` : t("request_book")}
          </span>
        </div>

        {totalDelay > 0 && (
          <div className="mt-2.5 text-xs bg-saffron/10 text-charcoal/80 rounded-lg px-3 py-1.5 inline-flex items-center gap-1.5">
            ⚠️ {t("traffic_warning")} {ride.traffic_delays.map((d) => d.point).join(", ")}: +
            {totalDelay} {t("min_short")}
          </div>
        )}
      </Link>
    </motion.div>
  );
}
