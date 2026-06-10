import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Ride } from "../types";
import { api, ApiError } from "../lib/api";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { formatUSD, formatLBP } from "../lib/format";
import SeatPicker from "./SeatPicker";
import Confetti from "./Confetti";

type Step = 0 | 1 | 2 | 3;
const PAYMENTS = ["cash", "omt", "whish"] as const;

// Booking flow (spec: page 7). Bottom sheet on mobile, centered modal on
// desktop. Success: route line draws itself + confetti + car bounce-in.
export default function BookingModal({
  ride,
  open,
  onClose,
  initialSeats,
  onBooked,
}: {
  ride: Ride;
  open: boolean;
  onClose: () => void;
  initialSeats: number[];
  onBooked: () => void;
}) {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [seats, setSeats] = useState<number[]>(initialSeats);
  const [pickup, setPickup] = useState(ride.waypoints[0]?.name ?? ride.from_location);
  const [payment, setPayment] = useState<(typeof PAYMENTS)[number]>("cash");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"confirmed" | "pending" | null>(null);

  // The modal stays mounted while closed, so pick up the seats chosen on the
  // page each time it opens (useState only captures the mount-time value).
  useEffect(() => {
    if (open) setSeats(initialSeats);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const fee = Math.round(ride.price_usd * 0.1 * 100) / 100;
  const totalUsd = (ride.price_usd + fee) * seats.length;
  const totalLbp = Math.round((ride.price_lbp * 1.1 * seats.length) / 1000) * 1000;

  const steps = [t("step_seats"), t("step_pickup"), t("step_payment"), t("step_confirm")];

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const booking = await api.post<{ status: string }>(`/rides/${ride.id}/book`, {
        seats,
        pickup_waypoint: pickup,
      });
      setDone(booking.status === "confirmed" ? "confirmed" : "pending");
      onBooked();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t("error_generic"));
    } finally {
      setSubmitting(false);
    }
  };

  const close = () => {
    setStep(0);
    setDone(null);
    setError(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-sm flex items-end md:items-center justify-center"
          onClick={close}
        >
          <motion.div
            // Sheet slides up from the bottom (mobile) / fades+scales (desktop)
            initial={{ y: "100%", opacity: 0.8, scale: 1 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full md:max-w-lg rounded-t-3xl md:rounded-3xl shadow-2xl relative overflow-hidden max-h-[92vh] overflow-y-auto"
          >
            {done ? (
              <SuccessScreen
                kind={done}
                ride={ride}
                onViewRides={() => {
                  close();
                  navigate("/dashboard");
                }}
                onClose={close}
              />
            ) : (
              <div className="p-5 md:p-7">
                <div className="md:hidden mx-auto w-10 h-1 rounded-full bg-charcoal/15 mb-4" />
                <h2 className="font-display font-bold text-xl text-cedar mb-1">
                  {t("booking_title")}
                </h2>
                <p className="text-sm text-charcoal/60 mb-4">
                  {ride.from_location} → {ride.to_location}
                </p>

                {/* Step dots */}
                <div className="flex items-center gap-1.5 mb-6">
                  {steps.map((label, i) => (
                    <div key={label} className="flex items-center gap-1.5 flex-1 last:flex-none">
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                          i < step
                            ? "bg-cedar text-limestone"
                            : i === step
                              ? "bg-saffron text-charcoal"
                              : "bg-mist text-charcoal/40"
                        }`}
                      >
                        {i < step ? "✓" : i + 1}
                      </span>
                      {i < steps.length - 1 && (
                        <span
                          className={`h-0.5 flex-1 rounded ${i < step ? "bg-cedar" : "bg-mist"}`}
                        />
                      )}
                    </div>
                  ))}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.2 }}
                  >
                    {step === 0 && (
                      <div>
                        <p className="text-sm font-semibold mb-3">{t("pick_seats")}</p>
                        <SeatPicker
                          totalSeats={ride.total_seats}
                          taken={ride.seats_taken}
                          selected={seats}
                          onToggle={(s) =>
                            setSeats((cur) =>
                              cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]
                            )
                          }
                        />
                      </div>
                    )}
                    {step === 1 && (
                      <div className="space-y-2">
                        <p className="text-sm font-semibold mb-1">{t("step_pickup")}</p>
                        {ride.waypoints.slice(0, -1).map((w) => (
                          <label
                            key={w.name}
                            className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                              pickup === w.name
                                ? "border-cedar bg-cedar/5"
                                : "border-mist hover:border-charcoal/20"
                            }`}
                          >
                            <input
                              type="radio"
                              name="pickup"
                              checked={pickup === w.name}
                              onChange={() => setPickup(w.name)}
                              className="accent-cedar"
                            />
                            <span className="text-sm font-medium">
                              {lang === "ar" ? w.name_ar : w.name}
                            </span>
                          </label>
                        ))}
                        {ride.pickup_landmark && (
                          <p className="text-xs text-charcoal/50">📍 {ride.pickup_landmark}</p>
                        )}
                      </div>
                    )}
                    {step === 2 && (
                      <div className="space-y-2">
                        {PAYMENTS.map((p) => (
                          <label
                            key={p}
                            className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                              payment === p
                                ? "border-cedar bg-cedar/5"
                                : "border-mist hover:border-charcoal/20"
                            }`}
                          >
                            <input
                              type="radio"
                              name="payment"
                              checked={payment === p}
                              onChange={() => setPayment(p)}
                              className="accent-cedar"
                            />
                            <span className="text-xl">
                              {p === "cash" ? "💵" : p === "omt" ? "🏪" : "📲"}
                            </span>
                            <span>
                              <span className="block text-sm font-bold">
                                {t(`payment_${p}` as "payment_cash")}
                              </span>
                              <span className="block text-xs text-charcoal/50">
                                {t(`payment_${p}_sub` as "payment_cash_sub")}
                              </span>
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                    {step === 3 && (
                      <div className="bg-mist/60 rounded-xl p-4 text-sm space-y-2">
                        <div className="flex justify-between">
                          <span>
                            {t("seat_price")} × {seats.length}
                          </span>
                          <span className="font-semibold">
                            {formatUSD(ride.price_usd * seats.length, lang)}
                          </span>
                        </div>
                        <div className="flex justify-between text-charcoal/60">
                          <span>{t("service_fee")}</span>
                          <span>{formatUSD(fee * seats.length, lang)}</span>
                        </div>
                        <div className="border-t border-charcoal/10 pt-2 flex justify-between font-bold text-cedar">
                          <span>{t("total")}</span>
                          <span>
                            {formatUSD(totalUsd, lang)}
                            <span className="block text-[11px] font-normal text-charcoal/50 text-end">
                              {formatLBP(totalLbp, lang)}
                            </span>
                          </span>
                        </div>
                        <p className="text-xs text-charcoal/50 pt-1">
                          {t(`payment_${payment}` as "payment_cash")} ·{" "}
                          {lang === "ar" ? `التحميل: ` : `Pickup: `}
                          {pickup}
                        </p>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>

                {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

                <div className="flex gap-2 mt-6">
                  {step > 0 && (
                    <button
                      onClick={() => setStep((s) => (s - 1) as Step)}
                      className="px-5 py-2.5 rounded-xl bg-mist text-sm font-semibold hover:bg-charcoal/10"
                    >
                      {t("back")}
                    </button>
                  )}
                  {!user && step === 3 ? (
                    <button
                      onClick={() => navigate("/login")}
                      className="flex-1 px-5 py-2.5 rounded-xl bg-cedar text-limestone text-sm font-bold"
                    >
                      {t("login_to_book")}
                    </button>
                  ) : (
                    <button
                      disabled={(step === 0 && seats.length === 0) || submitting}
                      onClick={() => (step === 3 ? confirm() : setStep((s) => (s + 1) as Step))}
                      className="flex-1 px-5 py-2.5 rounded-xl bg-saffron text-charcoal text-sm font-bold hover:bg-saffron-light disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {step === 3 ? (submitting ? "…" : t("confirm_booking")) : t("next")}
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SuccessScreen({
  kind,
  ride,
  onViewRides,
  onClose,
}: {
  kind: "confirmed" | "pending";
  ride: Ride;
  onViewRides: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="relative p-8 text-center overflow-hidden">
      <Confetti />
      {/* Route draws itself from origin to destination, car arrives with a bounce */}
      <svg viewBox="0 0 300 80" className="w-full max-w-xs mx-auto mb-4">
        <motion.path
          d="M 20 60 C 90 60, 110 20, 170 25 S 260 45, 285 30"
          stroke="#1A4731"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="2 9"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
        />
        <circle cx="20" cy="60" r="6" fill="#1A4731" />
        <motion.g
          initial={{ x: -260, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.9, type: "spring", stiffness: 180, damping: 11 }}
        >
          <circle cx="285" cy="30" r="10" fill="#F0A500" />
          <text x="285" y="35" textAnchor="middle" fontSize="12">
            🚗
          </text>
        </motion.g>
        <text x="20" y="78" textAnchor="middle" fontSize="10" fill="#1C1C1E" opacity="0.6">
          {ride.from_location}
        </text>
        <text x="280" y="14" textAnchor="middle" fontSize="10" fill="#1C1C1E" opacity="0.6">
          {ride.to_location}
        </text>
      </svg>
      <motion.h3
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="font-display font-bold text-2xl text-cedar"
      >
        {kind === "confirmed" ? t("booking_success") : t("booking_requested")}
      </motion.h3>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-sm text-charcoal/60 mt-2"
      >
        {kind === "confirmed" ? t("booking_success_sub") : t("booking_requested_sub")}
      </motion.p>
      <div className="flex gap-2 justify-center mt-6">
        <button onClick={onClose} className="px-5 py-2.5 rounded-xl bg-mist text-sm font-semibold">
          {t("close")}
        </button>
        <button
          onClick={onViewRides}
          className="px-5 py-2.5 rounded-xl bg-cedar text-limestone text-sm font-bold"
        >
          {t("view_my_rides")}
        </button>
      </div>
    </div>
  );
}
