import { useI18n } from "../i18n/I18nContext";

export interface Filters {
  minHour: number;
  maxHour: number;
  maxPrice: number;
  minRating: number;
  acOnly: boolean;
  noSmoking: boolean;
  womenOnly: boolean;
  instantOnly: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  minHour: 0,
  maxHour: 24,
  maxPrice: 20,
  minRating: 0,
  acOnly: false,
  noSmoking: false,
  womenOnly: false,
  instantOnly: false,
};

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-1.5 cursor-pointer text-sm">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-10 h-6 rounded-full p-0.5 transition-colors ${
          checked ? "bg-cedar" : "bg-charcoal/20"
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-[#fdfcfa] shadow transition-transform ${
            checked ? "translate-x-4 rtl:-translate-x-4" : ""
          }`}
        />
      </button>
    </label>
  );
}

export default function FilterSidebar({
  filters,
  onChange,
}: {
  filters: Filters;
  onChange: (f: Filters) => void;
}) {
  const { t } = useI18n();
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });

  return (
    <div className="bg-white rounded-2xl shadow-card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-bold text-cedar">{t("filters")}</h3>
        <button
          onClick={() => onChange(DEFAULT_FILTERS)}
          className="text-xs text-coastal hover:underline"
        >
          {t("clear_filters")}
        </button>
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">
          {t("departure_window")}
        </label>
        <div className="flex items-center gap-2 mt-2">
          <select
            value={filters.minHour}
            onChange={(e) => set({ minHour: Number(e.target.value) })}
            className="bg-mist rounded-lg px-2 py-1.5 text-sm flex-1"
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, "0")}:00
              </option>
            ))}
          </select>
          <span className="text-charcoal/40">—</span>
          <select
            value={filters.maxHour}
            onChange={(e) => set({ maxHour: Number(e.target.value) })}
            className="bg-mist rounded-lg px-2 py-1.5 text-sm flex-1"
          >
            {Array.from({ length: 24 }, (_, h) => h + 1).map((h) => (
              <option key={h} value={h}>
                {String(h % 24).padStart(2, "0")}:00
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/50 flex justify-between">
          {t("price_range")}
          <span className="text-cedar font-bold">${filters.maxPrice}</span>
        </label>
        <input
          type="range"
          min={1}
          max={20}
          value={filters.maxPrice}
          onChange={(e) => set({ maxPrice: Number(e.target.value) })}
          className="w-full mt-2 accent-cedar"
        />
      </div>

      <div>
        <label className="text-xs font-semibold uppercase tracking-wide text-charcoal/50 flex justify-between">
          {t("min_rating")}
          <span className="text-cedar font-bold">
            {filters.minRating > 0 ? `${filters.minRating}★+` : "—"}
          </span>
        </label>
        <input
          type="range"
          min={0}
          max={5}
          step={0.5}
          value={filters.minRating}
          onChange={(e) => set({ minRating: Number(e.target.value) })}
          className="w-full mt-2 accent-saffron"
        />
      </div>

      <div className="border-t border-charcoal/10 pt-3">
        <Toggle checked={filters.acOnly} onChange={(v) => set({ acOnly: v })} label={`❄ ${t("pref_ac_required")}`} />
        <Toggle checked={filters.noSmoking} onChange={(v) => set({ noSmoking: v })} label={`🚭 ${t("pref_no_smoking")}`} />
        <Toggle checked={filters.womenOnly} onChange={(v) => set({ womenOnly: v })} label={t("pref_women_only")} />
        <Toggle checked={filters.instantOnly} onChange={(v) => set({ instantOnly: v })} label={`⚡ ${t("instant_book")}`} />
      </div>
    </div>
  );
}
