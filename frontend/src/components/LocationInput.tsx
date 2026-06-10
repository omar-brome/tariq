import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../lib/api";
import { LocationItem } from "../types";
import { useI18n } from "../i18n/I18nContext";

// Autocomplete over the seeded Lebanese locations table.
export default function LocationInput({
  value,
  onChange,
  placeholder,
  label,
  compact = false,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
  compact?: boolean;
}) {
  const { lang } = useI18n();
  const [suggestions, setSuggestions] = useState<LocationItem[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const debounce = useRef<number>();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const fetchSuggestions = (q: string) => {
    window.clearTimeout(debounce.current);
    debounce.current = window.setTimeout(async () => {
      try {
        const items = await api.get<LocationItem[]>(`/locations?q=${encodeURIComponent(q)}`);
        setSuggestions(items);
        setOpen(items.length > 0);
      } catch {
        /* backend not up yet — autocomplete silently off */
      }
    }, 150);
  };

  return (
    <div ref={wrapRef} className="relative">
      {label && (
        <label className="block text-[11px] font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
          {label}
        </label>
      )}
      <input
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          fetchSuggestions(e.target.value);
        }}
        onFocus={() => value && fetchSuggestions(value)}
        placeholder={placeholder}
        className={`w-full bg-mist rounded-xl border border-transparent focus:border-cedar focus:outline-none text-sm text-charcoal placeholder:text-charcoal/35 ${
          compact ? "px-3 py-2" : "px-4 py-3"
        }`}
      />
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute z-30 mt-1 w-full bg-white rounded-xl shadow-card-hover border border-charcoal/10 overflow-hidden max-h-64 overflow-y-auto"
          >
            {suggestions.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="w-full text-start px-4 py-2.5 text-sm hover:bg-mist flex items-center justify-between gap-2"
                  onClick={() => {
                    onChange(lang === "ar" ? s.name_ar : s.name_en);
                    setOpen(false);
                  }}
                >
                  <span>
                    <span className="font-medium">{lang === "ar" ? s.name_ar : s.name_en}</span>
                    <span className="text-charcoal/40 ms-2 text-xs">{s.region}</span>
                  </span>
                  <span className="text-charcoal/30 text-xs font-arabic">
                    {lang === "ar" ? s.name_en : s.name_ar}
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
