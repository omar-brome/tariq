import { motion } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";

// Visual car layout, top-down. Seat 0 = front passenger; 1-3 = back row.
// Selecting springs the seat 1→1.15→1 (spec: animation #3); unavailable
// seats get an X that draws itself in.
export default function SeatPicker({
  totalSeats,
  taken,
  selected,
  onToggle,
}: {
  totalSeats: number;
  taken: number[];
  selected: number[];
  onToggle: (seat: number) => void;
}) {
  const { t } = useI18n();

  const Seat = ({ index }: { index: number }) => {
    const isTaken = taken.includes(index);
    const isSelected = selected.includes(index);
    return (
      <motion.button
        type="button"
        disabled={isTaken}
        onClick={() => onToggle(index)}
        animate={
          isSelected
            ? { scale: [1, 1.15, 1], backgroundColor: "#1A4731" }
            : { scale: 1, backgroundColor: isTaken ? "#D8D2C6" : "#E8EDF2" }
        }
        transition={{ type: "spring", stiffness: 500, damping: 15 }}
        className={`relative w-16 h-16 rounded-2xl border-2 flex items-center justify-center ${
          isTaken
            ? "border-charcoal/15 cursor-not-allowed"
            : isSelected
              ? "border-cedar"
              : "border-charcoal/20 hover:border-cedar cursor-pointer"
        }`}
        aria-label={`Seat ${index + 1}${isTaken ? " (taken)" : ""}`}
      >
        {/* seat back */}
        <span
          className={`absolute top-1.5 inset-x-3 h-2 rounded-full ${
            isSelected ? "bg-limestone/40" : "bg-charcoal/15"
          }`}
        />
        {isTaken ? (
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="#1C1C1E" strokeOpacity="0.4" strokeWidth="2.5" strokeLinecap="round">
            <motion.path
              d="M7 7l10 10"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            />
            <motion.path
              d="M17 7L7 17"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.3, delay: 0.35 }}
            />
          </svg>
        ) : isSelected ? (
          <motion.svg
            viewBox="0 0 24 24"
            className="w-7 h-7"
            fill="none"
            stroke="#F5F0E8"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <motion.path
              d="M5 12.5 10 17.5 19 7"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.25 }}
            />
          </motion.svg>
        ) : (
          <span className="text-charcoal/40 font-bold text-sm">{index + 1}</span>
        )}
      </motion.button>
    );
  };

  const backRow = [1, 2, 3].slice(0, Math.max(totalSeats - 1, 0));

  return (
    <div className="overflow-x-auto no-scrollbar py-1">
      {/* Top-down car body — scrolls horizontally on small screens per spec */}
      <div className="relative mx-auto w-fit min-w-[260px] bg-white border-2 border-charcoal/15 rounded-[2.5rem] px-6 py-5 flex flex-col gap-4">
        {/* windshield hint */}
        <div className="absolute -top-0.5 inset-x-10 h-2 rounded-full bg-coastal/20" />
        {/* Front row: driver (left) + front passenger seat 0 */}
        <div className="flex gap-10 justify-center">
          <div className="w-16 h-16 rounded-2xl bg-cedar/10 border-2 border-cedar/30 flex flex-col items-center justify-center gap-0.5">
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-cedar" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="8" />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" />
              <path d="M12 4v5.5M5 14.5l4.8-1.6M19 14.5l-4.8-1.6" strokeLinecap="round" />
            </svg>
            <span className="text-[9px] font-bold text-cedar uppercase">{t("seat_driver")}</span>
          </div>
          {totalSeats >= 1 && <Seat index={0} />}
        </div>
        {/* Back row */}
        {backRow.length > 0 && (
          <div className="flex gap-3 justify-center">
            {backRow.map((i) => (
              <Seat key={i} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
