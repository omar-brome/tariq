import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { useRide } from "../hooks/useRides";
import { useAuth } from "../hooks/useAuth";
import { formatDateTime, formatTime, formatLBP, formatUSD } from "../lib/format";
import SeatPicker from "../components/SeatPicker";
import WaypointTimeline from "../components/WaypointTimeline";
import BookingModal from "../components/BookingModal";
import StarRating from "../components/StarRating";
import VerifiedBadges from "../components/VerifiedBadges";
import RideCard from "../components/RideCard";
import MapPanel from "../components/MapPanel";
import { api } from "../lib/api";
import { Conversation } from "../types";

export default function RideDetail() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { ride, similar, loading, refetch } = useRide(id);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [bookingOpen, setBookingOpen] = useState(false);

  if (loading || !ride) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="bg-white/60 rounded-2xl h-72 animate-pulse" />
      </div>
    );
  }

  const fee = Math.round(ride.price_usd * 0.1 * 100) / 100;
  const whatsappText = encodeURIComponent(
    `🚗 Tariq ride: ${ride.from_location} → ${ride.to_location}, ${formatDateTime(
      ride.departure_time,
      lang
    )} — $${ride.price_usd}/seat. ${window.location.href}`
  );

  const messageDriver = async () => {
    if (!user) return navigate("/login");
    // Reuse an existing thread for this ride if there is one
    try {
      const convos = await api.get<Conversation[]>("/conversations");
      const existing = convos.find(
        (c) => c.ride_id === ride.id && c.other_user.id === ride.driver.id
      );
      if (existing) return navigate(`/messages/${existing.id}`);
    } catch {
      /* fall through */
    }
    navigate("/messages");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-card p-5 md:p-7"
      >
        <div className="flex flex-col md:flex-row md:items-start gap-5 justify-between">
          <div>
            <h1 className="font-display font-bold text-2xl md:text-3xl text-cedar">
              {ride.from_location} <span className="text-saffron">→</span> {ride.to_location}
            </h1>
            <p className="text-sm text-charcoal/60 mt-1">
              {t("departs")} {formatDateTime(ride.departure_time, lang)} · {t("arrives")}
              {formatTime(ride.estimated_arrival, lang)}
            </p>
            {ride.recurring !== "none" && (
              <span className="inline-block mt-2 text-xs bg-coastal/10 text-coastal font-semibold px-2.5 py-1 rounded-full">
                🔁 {ride.recurring === "daily" ? t("recurring_daily") : t("recurring_weekly")}
              </span>
            )}
            {ride.traffic_delays.length > 0 && (
              <div className="mt-3 text-xs bg-saffron/10 rounded-lg px-3 py-2 inline-flex items-center gap-1.5">
                ⚠️ {t("traffic_warning")}{" "}
                {ride.traffic_delays.map((d) => `${d.point} (+${d.minutes} ${t("min_short")})`).join(", ")}
              </div>
            )}
          </div>
          <div className="text-end shrink-0">
            <div className="font-display font-extrabold text-4xl text-cedar">
              {formatUSD(ride.price_usd, lang)}
            </div>
            <div className="text-sm text-charcoal/60">{formatLBP(ride.price_lbp, lang)}</div>
            <div className="text-xs text-charcoal/40">{t("per_seat")}</div>
            <div className="text-[11px] text-cedar/70 mt-1 max-w-[180px]">
              ⛽ {t("fuel_note", { x: formatLBP(ride.fuel_cost_per_seat_lbp, lang) })}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid md:grid-cols-[1fr_340px] gap-5 mt-5 items-start">
        <div className="space-y-5">
          {/* Driver card */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="bg-white rounded-2xl shadow-card p-5"
          >
            <div className="flex items-center gap-4">
              <Link to={`/profile/${ride.driver.id}`}>
                <img
                  src={ride.driver.profile_pic}
                  alt={ride.driver.name}
                  className="w-16 h-16 rounded-full object-cover ring-2 ring-saffron"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/profile/${ride.driver.id}`}
                  className="font-bold hover:text-cedar transition-colors"
                >
                  {ride.driver.name}
                </Link>
                <div className="flex items-center gap-2 text-sm text-charcoal/60">
                  <StarRating value={ride.driver.rating} size={14} />
                  {ride.driver.rating.toFixed(1)} · {ride.driver.rides_count} {t("total_rides")}
                </div>
                {ride.driver.mutual_friends > 0 && (
                  <div className="text-xs text-coastal mt-0.5">
                    👥 {ride.driver.mutual_friends} {t("mutual_friends")}
                  </div>
                )}
              </div>
              <button
                onClick={messageDriver}
                className="bg-mist hover:bg-cedar hover:text-limestone transition-colors rounded-xl px-4 py-2 text-sm font-semibold"
              >
                💬 {t("message_driver")}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <VerifiedBadges user={ride.driver} />
              {ride.driver.car_model && (
                <span className="text-xs text-charcoal/60">
                  🚘 {t("car")}: <strong>{ride.driver.car_model}</strong>
                  {ride.driver.car_color ? `, ${ride.driver.car_color}` : ""}
                </span>
              )}
            </div>
          </motion.section>

          {/* Seat picker */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="bg-white rounded-2xl shadow-card p-5"
          >
            <h2 className="font-display font-bold text-cedar mb-4">{t("pick_seats")}</h2>
            <SeatPicker
              totalSeats={ride.total_seats}
              taken={ride.seats_taken}
              selected={selectedSeats}
              onToggle={(s) =>
                setSelectedSeats((cur) =>
                  cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]
                )
              }
            />
          </motion.section>

          {/* Waypoints */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24 }}
            className="bg-white rounded-2xl shadow-card p-5"
          >
            <h2 className="font-display font-bold text-cedar mb-4">{t("route_timeline")}</h2>
            <WaypointTimeline ride={ride} />
          </motion.section>
        </div>

        {/* Sidebar: price + map + CTA */}
        <div className="space-y-5 md:sticky md:top-20">
          <div className="bg-white rounded-2xl shadow-card p-5">
            <h3 className="font-display font-bold text-cedar mb-3">{t("price_breakdown")}</h3>
            <div className="text-sm space-y-2">
              <div className="flex justify-between">
                <span>
                  {t("seat_price")} × {Math.max(selectedSeats.length, 1)}
                </span>
                <span className="font-semibold">
                  {formatUSD(ride.price_usd * Math.max(selectedSeats.length, 1), lang)}
                </span>
              </div>
              <div className="flex justify-between text-charcoal/60">
                <span>{t("service_fee")}</span>
                <span>{formatUSD(fee * Math.max(selectedSeats.length, 1), lang)}</span>
              </div>
              <div className="border-t border-charcoal/10 pt-2 flex justify-between font-bold text-cedar">
                <span>{t("total")}</span>
                <span className="text-end">
                  {formatUSD((ride.price_usd + fee) * Math.max(selectedSeats.length, 1), lang)}
                  <span className="block text-[11px] font-normal text-charcoal/50">
                    {formatLBP(Math.round(ride.price_lbp * 1.1) * Math.max(selectedSeats.length, 1), lang)}
                  </span>
                </span>
              </div>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={ride.available_seats === 0}
              onClick={() => {
                if (selectedSeats.length === 0) {
                  const firstFree = Array.from({ length: ride.total_seats }, (_, i) => i).find(
                    (i) => !ride.seats_taken.includes(i)
                  );
                  if (firstFree !== undefined) setSelectedSeats([firstFree]);
                }
                setBookingOpen(true);
              }}
              className="w-full mt-4 bg-saffron hover:bg-saffron-light text-charcoal font-bold rounded-xl py-3 disabled:opacity-40"
            >
              {ride.instant_book ? `⚡ ${t("book_now")}` : t("request_to_book")}
            </motion.button>
            <a
              href={`https://wa.me/?text=${whatsappText}`}
              target="_blank"
              rel="noreferrer"
              className="block text-center w-full mt-2 bg-[#25D366]/10 text-[#128C7E] font-semibold rounded-xl py-2.5 text-sm hover:bg-[#25D366]/20 transition-colors"
            >
              🟢 {t("share_whatsapp")}
            </a>
          </div>
          <div className="hidden md:block h-72">
            <MapPanel rides={[ride]} highlight={ride.id} />
          </div>
        </div>
      </div>

      {/* Similar rides */}
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display font-bold text-xl text-cedar mb-4">{t("similar_rides")}</h2>
          <motion.div
            className="grid md:grid-cols-2 gap-3"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          >
            {similar.map((r) => (
              <RideCard key={r.id} ride={r} />
            ))}
          </motion.div>
        </section>
      )}

      <BookingModal
        ride={ride}
        open={bookingOpen}
        initialSeats={selectedSeats}
        onClose={() => setBookingOpen(false)}
        onBooked={refetch}
      />
    </div>
  );
}
