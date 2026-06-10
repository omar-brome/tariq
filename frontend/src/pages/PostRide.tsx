import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, Reorder } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { useExchangeRate } from "../hooks/useRides";
import { api } from "../lib/api";
import { LocationItem, Ride, Waypoint } from "../types";
import StepWizard from "../components/StepWizard";
import LocationInput from "../components/LocationInput";
import MapPanel from "../components/MapPanel";
import Confetti from "../components/Confetti";
import { formatLBP, todayISO } from "../lib/format";

interface Wp extends Waypoint {
  _key: string;
}

async function lookupCoords(name: string): Promise<Pick<Waypoint, "lat" | "lng" | "name_ar">> {
  try {
    const items = await api.get<LocationItem[]>(`/locations?q=${encodeURIComponent(name)}`);
    if (items[0]) return { lat: items[0].lat, lng: items[0].lng, name_ar: items[0].name_ar };
  } catch {
    /* coords optional */
  }
  return { lat: 33.85, lng: 35.5, name_ar: name };
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export default function PostRide() {
  const { t, lang } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const rate = useExchangeRate();

  const [step, setStep] = useState(0);
  // Step 1 — route
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [fromCoords, setFromCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [toCoords, setToCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [waypoints, setWaypoints] = useState<Wp[]>([]);
  const [newWp, setNewWp] = useState("");
  const [lastPin, setLastPin] = useState<Waypoint | null>(null);
  // Step 2 — schedule
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState("07:00");
  const [recurring, setRecurring] = useState<"none" | "daily" | "weekly">("none");
  // Step 3 — preferences
  const [seats, setSeats] = useState(3);
  const [prefs, setPrefs] = useState({
    ac: true,
    music: true,
    smoking: false,
    gender_preference: "any" as "any" | "women_only",
    luggage: true,
  });
  // Step 4 — pricing
  const [currency, setCurrency] = useState<"usd" | "lbp">("usd");
  const [priceUsd, setPriceUsd] = useState<number | null>(null);
  const [instantBook, setInstantBook] = useState(true);
  const [landmark, setLandmark] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState<Ride | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  // Distance-based suggested price (Lebanese fuel-split heuristic):
  // $1 base + ~$0.07/km, snapped to the half dollar.
  const distanceKm = useMemo(() => {
    if (!fromCoords || !toCoords) return null;
    let km = haversineKm(fromCoords, toCoords) * 1.25; // road factor
    return Math.round(km);
  }, [fromCoords, toCoords]);

  const suggestedUsd = useMemo(() => {
    if (!distanceKm) return 4;
    return Math.max(Math.round((1 + distanceKm * 0.07) * 2) / 2, 2);
  }, [distanceKm]);

  const effectiveUsd = priceUsd ?? suggestedUsd;
  const effectiveLbp = Math.round((effectiveUsd * rate) / 1000) * 1000;

  const addWaypoint = async () => {
    const name = newWp.trim();
    if (!name) return;
    const coords = await lookupCoords(name);
    const wp: Wp = { _key: `${name}-${Date.now()}`, name, offset_min: 0, ...coords };
    setWaypoints((w) => [...w, wp]);
    setLastPin(wp); // pin drops onto the map with a bounce (spec: animation #9)
    setNewWp("");
  };

  const buildWaypoints = (): Waypoint[] => {
    const duration = 60 + waypoints.length * 8;
    const mids = waypoints.map((w, i) => ({
      name: w.name,
      name_ar: w.name_ar,
      lat: w.lat,
      lng: w.lng,
      offset_min: Math.round(((i + 1) / (waypoints.length + 1)) * duration),
    }));
    return [
      {
        name: from,
        name_ar: from,
        lat: fromCoords?.lat ?? 33.85,
        lng: fromCoords?.lng ?? 35.5,
        offset_min: 0,
      },
      ...mids,
      {
        name: to,
        name_ar: to,
        lat: toCoords?.lat ?? 33.89,
        lng: toCoords?.lng ?? 35.5,
        offset_min: duration,
      },
    ];
  };

  const publish = async () => {
    setPublishing(true);
    setError(null);
    try {
      const ride = await api.post<Ride>("/rides", {
        from_location: from,
        to_location: to,
        waypoints: buildWaypoints(),
        departure_time: `${date}T${time}:00`,
        duration_min: 60 + waypoints.length * 8,
        total_seats: seats,
        price_usd: effectiveUsd,
        preferences: prefs,
        instant_book: instantBook,
        recurring,
        pickup_landmark: landmark || null,
      });
      setPublished(ride);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("error_generic"));
    } finally {
      setPublishing(false);
    }
  };

  if (published) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center relative">
        <Confetti />
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
          <div className="text-6xl mb-4">🛣️</div>
          <h1 className="font-display font-bold text-3xl text-cedar">{t("ride_published")}</h1>
          <p className="text-charcoal/60 mt-2">
            {published.from_location} → {published.to_location}
          </p>
          <button
            onClick={() => navigate(`/rides/${published.id}`)}
            className="mt-6 bg-saffron text-charcoal font-bold rounded-xl px-8 py-3"
          >
            {t("view_my_rides")} →
          </button>
        </motion.div>
      </div>
    );
  }

  const steps = [
    { label: t("step_route"), icon: "🗺️" },
    { label: t("step_schedule"), icon: "🕖" },
    { label: t("step_prefs"), icon: "⚙️" },
    { label: t("step_pricing"), icon: "💵" },
  ];

  const canNext =
    step === 0 ? from.trim().length > 1 && to.trim().length > 1 : step === 1 ? !!date && !!time : true;

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8">
      <h1 className="font-display font-bold text-2xl md:text-3xl text-cedar mb-6">
        {t("post_title")}
      </h1>
      <div className="grid md:grid-cols-[1fr_300px] gap-5 items-start">
        <StepWizard
          steps={steps}
          current={step}
          onBack={() => setStep((s) => s - 1)}
          onNext={() => {
            if (step === 3) publish();
            else {
              if (step === 0) {
                lookupCoords(from).then((c) => setFromCoords(c));
                lookupCoords(to).then((c) => setToCoords(c));
              }
              setStep((s) => s + 1);
            }
          }}
          nextLabel={step === 3 ? (publishing ? "…" : t("publish_ride")) : t("next")}
          nextDisabled={!canNext || publishing}
        >
          {step === 0 && (
            <div className="space-y-4">
              <LocationInput label={t("search_from")} value={from} onChange={setFrom} placeholder={t("from_placeholder")} />
              <LocationInput label={t("search_to")} value={to} onChange={setTo} placeholder={t("to_placeholder")} />
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                  {t("add_waypoint")}
                </label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <LocationInput value={newWp} onChange={setNewWp} placeholder="Khalde, Cola…" compact />
                  </div>
                  <button
                    type="button"
                    onClick={addWaypoint}
                    className="bg-cedar text-limestone rounded-xl px-4 text-sm font-semibold"
                  >
                    +
                  </button>
                </div>
                {waypoints.length > 0 && (
                  <>
                    <p className="text-xs text-charcoal/45 mt-2">{t("waypoints_hint")}</p>
                    <Reorder.Group
                      axis="y"
                      values={waypoints}
                      onReorder={setWaypoints}
                      className="mt-2 space-y-1.5"
                    >
                      {waypoints.map((w) => (
                        <Reorder.Item
                          key={w._key}
                          value={w}
                          whileDrag={{ scale: 1.03, boxShadow: "0 8px 24px rgba(26,71,49,0.2)" }}
                          className="flex items-center gap-2 bg-mist rounded-xl px-3 py-2 text-sm cursor-grab active:cursor-grabbing"
                        >
                          <span className="text-charcoal/30">⠿</span>
                          <span className="font-medium flex-1">{w.name}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setWaypoints((ws) => ws.filter((x) => x._key !== w._key))
                            }
                            className="text-charcoal/40 hover:text-red-500"
                          >
                            ✕
                          </button>
                        </Reorder.Item>
                      ))}
                    </Reorder.Group>
                  </>
                )}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                    {t("departure_date")}
                  </label>
                  <input
                    type="date"
                    value={date}
                    min={todayISO()}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-mist rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                    {t("departure_time")}
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-mist rounded-xl px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-2">
                  {t("recurring_ride")}
                </label>
                <div className="flex gap-2">
                  {(["none", "daily", "weekly"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRecurring(r)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                        recurring === r ? "bg-cedar text-limestone" : "bg-mist hover:bg-charcoal/10"
                      }`}
                    >
                      {r === "none"
                        ? t("recurring_none")
                        : r === "daily"
                          ? t("recurring_daily")
                          : t("recurring_weekly")}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-2">
                  {t("seats_available")}
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSeats(n)}
                      className={`w-12 h-12 rounded-xl font-bold transition-colors ${
                        seats === n ? "bg-saffron text-charcoal" : "bg-mist hover:bg-charcoal/10"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["ac", `❄ ${t("pref_ac")}`],
                    ["music", `🎵 ${t("music_allowed")}`],
                    ["smoking", `🚬 ${t("smoking_allowed")}`],
                    ["luggage", `🧳 ${t("luggage_space")}`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, [key]: !p[key] }))}
                    className={`px-3 py-3 rounded-xl text-sm font-semibold text-start transition-colors ${
                      prefs[key] ? "bg-cedar/10 text-cedar ring-2 ring-cedar/40" : "bg-mist"
                    }`}
                  >
                    {label} {prefs[key] ? "✓" : ""}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-2">
                  {t("gender_pref")}
                </label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, gender_preference: "any" }))}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                      prefs.gender_preference === "any" ? "bg-cedar text-limestone" : "bg-mist"
                    }`}
                  >
                    {t("pref_any_gender")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, gender_preference: "women_only" }))}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold ${
                      prefs.gender_preference === "women_only"
                        ? "bg-cedar text-limestone"
                        : "bg-mist"
                    }`}
                  >
                    {t("pref_women_only")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="bg-cedar/5 border border-cedar/20 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-cedar/70">
                      {t("suggested_price")}
                    </div>
                    <div className="font-display font-extrabold text-3xl text-cedar">
                      ${suggestedUsd}
                      <span className="text-sm font-body font-normal text-charcoal/50 ms-2">
                        {formatLBP(Math.round((suggestedUsd * rate) / 1000) * 1000, lang)}
                      </span>
                    </div>
                    <div className="text-xs text-charcoal/50 mt-0.5">
                      {t("suggested_price_hint")}
                      {distanceKm ? ` · ~${distanceKm} km` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPriceUsd(suggestedUsd)}
                    className="bg-cedar text-limestone rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    ✓
                  </button>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/50">
                    {t("price_per_seat")}
                  </label>
                  <div className="flex rounded-lg overflow-hidden border border-charcoal/15 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setCurrency("usd")}
                      className={`px-3 py-1 ${currency === "usd" ? "bg-cedar text-limestone" : "bg-white"}`}
                    >
                      USD
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency("lbp")}
                      className={`px-3 py-1 ${currency === "lbp" ? "bg-cedar text-limestone" : "bg-white"}`}
                    >
                      {t("lbp")}
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min={1}
                  step={currency === "usd" ? 0.5 : 10000}
                  value={currency === "usd" ? effectiveUsd : effectiveLbp}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setPriceUsd(currency === "usd" ? v : Math.round((v / rate) * 2) / 2);
                  }}
                  className="w-full bg-mist rounded-xl px-4 py-3 text-lg font-bold"
                />
                <p className="text-xs text-charcoal/50 mt-1">
                  = {currency === "usd" ? formatLBP(effectiveLbp, lang) : `$${effectiveUsd}`} · ⛽ ~
                  {formatLBP(Math.round(effectiveLbp * 0.4), lang)} fuel share
                </p>
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                  {t("pickup_landmark_label")}
                </label>
                <input
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder={t("pickup_landmark_placeholder")}
                  className="w-full bg-mist rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-2">
                  {t("approval_mode")}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInstantBook(true)}
                    className={`p-3 rounded-xl text-start text-sm transition-colors ${
                      instantBook ? "bg-cedar/10 ring-2 ring-cedar/40" : "bg-mist"
                    }`}
                  >
                    <span className="font-bold block">⚡ {t("instant_book")}</span>
                    <span className="text-xs text-charcoal/55">{t("instant_book_sub")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInstantBook(false)}
                    className={`p-3 rounded-xl text-start text-sm transition-colors ${
                      !instantBook ? "bg-cedar/10 ring-2 ring-cedar/40" : "bg-mist"
                    }`}
                  >
                    <span className="font-bold block">✋ {t("request_book")}</span>
                    <span className="text-xs text-charcoal/55">{t("approval_sub")}</span>
                  </button>
                </div>
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
            </div>
          )}
        </StepWizard>

        {/* Live map preview with pin-drop bounce */}
        <div className="hidden md:block sticky top-20 h-[480px]">
          <MapPanel rides={[]} dropPin={lastPin} />
        </div>
      </div>
    </div>
  );
}
