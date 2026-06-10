import { Link, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

export default function Navbar({ transparent = false }: { transparent?: boolean }) {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "text-saffron"
        : transparent
          ? "text-limestone/90 hover:text-saffron"
          : "text-charcoal/80 hover:text-cedar"
    }`;

  return (
    <header
      className={`sticky top-0 z-40 ${
        transparent
          ? "bg-cedar/95 backdrop-blur border-b border-white/10"
          : "bg-limestone/90 backdrop-blur border-b border-charcoal/10"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <svg viewBox="0 0 100 100" className="w-9 h-9" aria-hidden>
            <circle cx="50" cy="50" r="48" fill={transparent ? "#F0A500" : "var(--color-cedar)"} />
            <path
              d="M20 70 Q 40 30 50 50 T 80 30"
              stroke={transparent ? "#1A4731" : "#F0A500"}
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          <span
            className={`font-display font-bold text-xl leading-none ${
              transparent ? "text-limestone" : "text-cedar"
            }`}
          >
            {t("appName")}
            <span className="block text-[11px] font-arabic text-saffron font-semibold">
              {lang === "en" ? "طريق" : "Tariq"}
            </span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/search" className={linkCls}>
            {t("nav_search")}
          </NavLink>
          <NavLink to="/post-ride" className={linkCls}>
            {t("nav_post")}
          </NavLink>
          {user && (
            <>
              <NavLink to="/dashboard" className={linkCls}>
                {t("nav_dashboard")}
              </NavLink>
              <NavLink to="/messages" className={linkCls}>
                {t("nav_messages")}
              </NavLink>
              {user.is_admin && (
                <NavLink to="/admin" className={linkCls}>
                  {t("nav_admin")}
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {/* Light / dark toggle */}
          <button
            onClick={toggleTheme}
            className={`w-9 h-9 rounded-full border flex items-center justify-center text-base transition-colors ${
              transparent
                ? "border-limestone/30 text-limestone hover:border-saffron"
                : "border-charcoal/20 text-charcoal hover:border-cedar"
            }`}
            aria-label="Toggle theme"
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          {/* EN | ع language toggle */}
          <button
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className={`relative px-3 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
              transparent
                ? "border-limestone/30 text-limestone hover:border-saffron"
                : "border-charcoal/20 text-charcoal hover:border-cedar"
            }`}
            aria-label="Toggle language"
          >
            <span className={lang === "en" ? "text-saffron" : ""}>EN</span>
            <span className="mx-1 opacity-40">|</span>
            <span className={`font-arabic ${lang === "ar" ? "text-saffron" : ""}`}>ع</span>
          </button>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2"
              >
                <img
                  src={user.profile_pic}
                  alt={user.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-saffron"
                />
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.15 }}
                    className="absolute end-0 mt-2 w-44 bg-white rounded-xl shadow-card-hover border border-charcoal/10 overflow-hidden py-1"
                  >
                    <button
                      className="w-full text-start px-4 py-2 text-sm hover:bg-mist"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate(`/profile/${user.id}`);
                      }}
                    >
                      {t("nav_profile")}
                    </button>
                    <button
                      className="w-full text-start px-4 py-2 text-sm hover:bg-mist"
                      onClick={() => {
                        setMenuOpen(false);
                        navigate("/dashboard");
                      }}
                    >
                      {t("nav_dashboard")}
                    </button>
                    <button
                      className="w-full text-start px-4 py-2 text-sm text-red-600 hover:bg-mist"
                      onClick={async () => {
                        setMenuOpen(false);
                        await logout();
                        navigate("/");
                      }}
                    >
                      {t("nav_logout")}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 rounded-full bg-saffron text-charcoal text-sm font-bold hover:bg-saffron-light transition-colors"
            >
              {t("nav_login")}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
