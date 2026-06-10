import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { ApiError } from "../lib/api";

export default function Login() {
  const { t } = useI18n();
  const { requestOtp, verifyOtp } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("+961 ");
  const [stage, setStage] = useState<"phone" | "otp">("phone");
  const [devCode, setDevCode] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await requestOtp(phone.trim());
      setDevCode(res.dev_code);
      setStage("otp");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await verifyOtp(phone.trim(), code.trim(), name.trim() || undefined);
      navigate("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.detail === "name_required") {
        setNeedsName(true);
        setError(null);
      } else {
        setError(err instanceof ApiError ? err.message : t("error_generic"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-card-hover p-7 md:p-9 w-full max-w-sm"
      >
        <svg viewBox="0 0 100 100" className="w-14 h-14 mb-4" aria-hidden>
          <circle cx="50" cy="50" r="48" fill="#1A4731" />
          <path d="M20 70 Q 40 30 50 50 T 80 30" stroke="#F0A500" strokeWidth="8" fill="none" strokeLinecap="round" />
        </svg>
        <h1 className="font-display font-bold text-2xl text-cedar">{t("login_title")}</h1>
        <p className="text-sm text-charcoal/60 mt-1 mb-6">{t("login_sub")}</p>

        <AnimatePresence mode="wait">
          {stage === "phone" ? (
            <motion.form
              key="phone"
              onSubmit={sendOtp}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                {t("phone_label")}
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                dir="ltr"
                inputMode="tel"
                className="w-full bg-mist rounded-xl px-4 py-3 text-lg font-semibold tracking-wide border border-transparent focus:border-cedar focus:outline-none"
                placeholder="+961 3 123 456"
              />
              <p className="text-xs text-charcoal/45 mt-1.5">{t("phone_hint")}</p>
              <button
                disabled={busy}
                className="w-full mt-5 bg-saffron hover:bg-saffron-light text-charcoal font-bold rounded-xl py-3 disabled:opacity-50"
              >
                {busy ? "…" : t("send_otp")}
              </button>
              <p className="text-xs text-center text-coastal mt-4 bg-coastal/5 rounded-lg py-2">
                💡 {t("try_demo")}
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="otp"
              onSubmit={verify}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                {t("otp_label")}
              </label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                dir="ltr"
                inputMode="numeric"
                autoFocus
                className="w-full bg-mist rounded-xl px-4 py-3 text-2xl font-bold tracking-[0.4em] text-center border border-transparent focus:border-cedar focus:outline-none"
                placeholder="••••••"
              />
              {devCode && (
                <p className="text-xs text-center mt-2 bg-saffron/10 rounded-lg py-2">
                  🔐 {t("otp_dev_hint")} <strong className="tracking-widest">{devCode}</strong>
                </p>
              )}
              {needsName && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold uppercase tracking-wide text-charcoal/50 mb-1">
                    {t("your_name")}
                  </label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                    className="w-full bg-mist rounded-xl px-4 py-3 border border-transparent focus:border-cedar focus:outline-none"
                    placeholder="Rami Khoury"
                  />
                </div>
              )}
              <button
                disabled={busy || code.length < 6}
                className="w-full mt-5 bg-cedar hover:bg-cedar-light text-limestone font-bold rounded-xl py-3 disabled:opacity-50"
              >
                {busy ? "…" : t("verify")}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
        {error && <p className="text-sm text-red-600 mt-3 text-center">{error}</p>}
      </motion.div>
    </div>
  );
}
