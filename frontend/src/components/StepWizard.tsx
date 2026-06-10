import { ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";

// Multi-step wizard shell for Post a Ride (spec: animation #4).
// Liquid-fill progress bar; completed step icons draw a checkmark;
// steps slide in from the right while the old one slides out left.
export default function StepWizard({
  steps,
  current,
  children,
  onBack,
  onNext,
  nextLabel,
  nextDisabled,
}: {
  steps: { label: string; icon: string }[];
  current: number;
  children: ReactNode;
  onBack: () => void;
  onNext: () => void;
  nextLabel: string;
  nextDisabled?: boolean;
}) {
  const { t, dir } = useI18n();
  const progress = (current / (steps.length - 1)) * 100;
  const slide = dir === "rtl" ? -1 : 1;

  return (
    <div className="bg-white rounded-2xl shadow-card overflow-hidden">
      {/* Progress header */}
      <div className="p-5 md:p-6 pb-4 border-b border-charcoal/8">
        <div className="flex justify-between mb-3">
          {steps.map((s, i) => {
            const doneStep = i < current;
            const active = i === current;
            return (
              <div key={s.label} className="flex flex-col items-center gap-1.5 flex-1">
                <motion.div
                  animate={{
                    backgroundColor: doneStep ? "#1A4731" : active ? "#F0A500" : "#E8EDF2",
                    scale: active ? 1.1 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
                >
                  {doneStep ? (
                    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#F5F0E8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <motion.path
                        d="M5 12.5 10 17.5 19 7"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.35 }}
                      />
                    </svg>
                  ) : (
                    <span>{s.icon}</span>
                  )}
                </motion.div>
                <span
                  className={`text-[11px] font-semibold ${
                    active ? "text-cedar" : "text-charcoal/40"
                  }`}
                >
                  {s.label}
                </span>
              </div>
            );
          })}
        </div>
        {/* Liquid-fill bar: spring overshoot + shimmer reads as liquid */}
        <div className="h-2 rounded-full bg-mist overflow-hidden relative">
          <motion.div
            animate={{ width: `${progress}%` }}
            transition={{ type: "spring", stiffness: 60, damping: 14 }}
            className="h-full rounded-full bg-gradient-to-r from-cedar via-cedar-light to-saffron relative overflow-hidden"
            style={{ minWidth: current > 0 ? 24 : 0 }}
          >
            <motion.div
              animate={{ x: ["-100%", "200%"] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
              className="absolute inset-y-0 w-1/3 bg-white/30 skew-x-12"
            />
          </motion.div>
        </div>
      </div>

      {/* Step content */}
      <div className="p-5 md:p-6 min-h-[320px] overflow-hidden">
        <AnimatePresence mode="wait" custom={slide}>
          <motion.div
            key={current}
            initial={{ opacity: 0, x: 48 * slide }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -48 * slide }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex gap-2 p-5 md:p-6 pt-0">
        {current > 0 && (
          <button
            onClick={onBack}
            className="px-5 py-2.5 rounded-xl bg-mist text-sm font-semibold hover:bg-charcoal/10"
          >
            {t("back")}
          </button>
        )}
        <button
          onClick={onNext}
          disabled={nextDisabled}
          className="flex-1 px-5 py-2.5 rounded-xl bg-saffron text-charcoal text-sm font-bold hover:bg-saffron-light disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
