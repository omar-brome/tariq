import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { useRideSearch } from "../hooks/useRides";
import SearchBar from "../components/SearchBar";
import RideCard from "../components/RideCard";
import MapPanel from "../components/MapPanel";
import FilterSidebar, { Filters, DEFAULT_FILTERS } from "../components/FilterSidebar";

export default function Search() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [showMap, setShowMap] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const date = params.get("date") ?? "";
  const seats = Number(params.get("seats") ?? 1);

  const { rides, loading } = useRideSearch({
    from_location: from || undefined,
    to_location: to || undefined,
    date: date || undefined,
    seats,
    max_price_usd: filters.maxPrice < 20 ? filters.maxPrice : undefined,
    min_departure_hour: filters.minHour > 0 ? filters.minHour : undefined,
    max_departure_hour: filters.maxHour < 24 ? filters.maxHour : undefined,
    ac: filters.acOnly || undefined,
    smoking: filters.noSmoking ? false : undefined,
    gender_preference: filters.womenOnly ? "women_only" : undefined,
    min_rating: filters.minRating > 0 ? filters.minRating : undefined,
    instant_book: filters.instantOnly || undefined,
  });

  const hovered = useMemo(() => rides[0]?.id, [rides]);

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-6">
      <SearchBar compact initial={{ from, to, date: date || undefined, seats }} />

      <div className="flex items-center justify-between mt-6 mb-4">
        <h1 className="font-display font-bold text-xl text-cedar">
          {t("results_for")}
          {from && to && (
            <span className="text-charcoal/60 font-body font-normal text-base ms-2">
              {from} → {to}
            </span>
          )}
          {!loading && (
            <span className="ms-2 text-sm bg-cedar text-limestone rounded-full px-2.5 py-0.5 align-middle">
              {rides.length}
            </span>
          )}
        </h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters((s) => !s)}
            className="lg:hidden bg-white shadow-card rounded-xl px-4 py-2 text-sm font-semibold"
          >
            ⚙ {t("filters")}
          </button>
          <button
            onClick={() => setShowMap((s) => !s)}
            className="md:hidden bg-white shadow-card rounded-xl px-4 py-2 text-sm font-semibold"
          >
            🗺 {showMap ? t("hide_map") : t("show_map")}
          </button>
        </div>
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="lg:hidden overflow-hidden mb-4"
          >
            <FilterSidebar filters={filters} onChange={setFilters} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile map toggle */}
      <AnimatePresence>
        {showMap && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 360, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden rounded-2xl mb-4"
          >
            <MapPanel rides={rides} highlight={hovered} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid lg:grid-cols-[260px_1fr_minmax(280px,360px)] md:grid-cols-[1fr_minmax(260px,320px)] grid-cols-1 gap-5 items-start">
        {/* Filters — desktop */}
        <aside className="hidden lg:block sticky top-20">
          <FilterSidebar filters={filters} onChange={setFilters} />
        </aside>

        {/* Results — staggered slide-up entrance (spec: animation #2, 60ms stagger) */}
        <div>
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-white/60 rounded-2xl h-36 animate-pulse" />
              ))}
            </div>
          ) : rides.length === 0 ? (
            <div className="bg-white rounded-2xl shadow-card p-10 text-center text-charcoal/60">
              <div className="text-4xl mb-3">🛣️</div>
              {t("no_results")}
            </div>
          ) : (
            <motion.div
              className="space-y-3"
              initial="hidden"
              animate="show"
              variants={{ show: { transition: { staggerChildren: 0.06 } } }}
            >
              {rides.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
            </motion.div>
          )}
        </div>

        {/* Map — desktop right panel */}
        <aside className="hidden md:block sticky top-20 h-[calc(100vh-7rem)]">
          <MapPanel rides={rides} highlight={hovered} />
        </aside>
      </div>
    </div>
  );
}
