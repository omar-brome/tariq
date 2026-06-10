import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";
import { todayISO } from "../lib/format";
import LocationInput from "./LocationInput";

export default function SearchBar({
  compact = false,
  initial,
}: {
  compact?: boolean;
  initial?: { from?: string; to?: string; date?: string; seats?: number };
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [from, setFrom] = useState(initial?.from ?? "Saida");
  const [to, setTo] = useState(initial?.to ?? "Beirut");
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [seats, setSeats] = useState(initial?.seats ?? 1);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      from,
      to,
      date,
      seats: String(seats),
    });
    navigate(`/search?${params.toString()}`);
  };

  return (
    <form
      onSubmit={submit}
      className={`bg-white rounded-2xl shadow-card-hover p-3 grid gap-2 ${
        compact
          ? "grid-cols-2 md:grid-cols-[1fr_1fr_auto_auto_auto] items-end"
          : "grid-cols-1 md:grid-cols-[1fr_1fr_auto_auto_auto] items-end"
      }`}
    >
      <LocationInput
        label={t("search_from")}
        value={from}
        onChange={setFrom}
        placeholder={t("from_placeholder")}
        compact
      />
      <LocationInput
        label={t("search_to")}
        value={to}
        onChange={setTo}
        placeholder={t("to_placeholder")}
        compact
      />
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
          {t("search_date")}
        </label>
        <input
          type="date"
          value={date}
          min={todayISO()}
          onChange={(e) => setDate(e.target.value)}
          className="bg-mist rounded-xl px-3 py-2 text-sm text-charcoal border border-transparent focus:border-cedar focus:outline-none w-full"
        />
      </div>
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
          {t("search_seats")}
        </label>
        <select
          value={seats}
          onChange={(e) => setSeats(Number(e.target.value))}
          className="bg-mist rounded-xl px-3 py-2 text-sm text-charcoal border border-transparent focus:border-cedar focus:outline-none"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="col-span-2 md:col-span-1 bg-saffron hover:bg-saffron-light text-charcoal font-bold rounded-xl px-5 py-2.5 text-sm transition-colors"
      >
        {t("search_cta")}
      </button>
    </form>
  );
}
