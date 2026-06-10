import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { PopularRoute } from "../types";
import RouteRibbon from "../components/RouteRibbon";
import SearchBar from "../components/SearchBar";
import Reveal from "../components/Reveal";
import StarRating from "../components/StarRating";

const TESTIMONIALS = [
  {
    name: "Rami K.",
    area: { en: "Saida → Hamra, daily", ar: "صيدا ← الحمرا، يومياً" },
    img: "https://i.pravatar.cc/96?img=12",
    rating: 5,
    text: {
      en: "I used to lose 2 hours and my nerves in the van. Now I share the ride with the same three people every morning — we even stop for manousheh.",
      ar: "كنت ضيّع ساعتين وأعصابي بالفان. هلق بطلع مع نفس التلاتة كل صبحية — حتى منوقف ناخد منقوشة.",
    },
  },
  {
    name: "Nour H.",
    area: { en: "Verdun → Saida, weekends", ar: "فردان ← صيدا، ويكاند" },
    img: "https://i.pravatar.cc/96?img=47",
    rating: 5,
    text: {
      en: "As a woman I love the women-only filter and seeing mutual friends before I book. It feels like getting a ride from a cousin.",
      ar: "كبنت، بحب فلتر النساء فقط وإني شوف الأصدقاء المشتركين قبل ما احجز. حاسة حالي طالعة مع قريبي.",
    },
  },
  {
    name: "Elie A.",
    area: { en: "Jounieh → Beirut, daily", ar: "جونية ← بيروت، يومياً" },
    img: "https://i.pravatar.cc/96?img=33",
    rating: 4.5,
    text: {
      en: "Fuel money used to eat my salary. Three passengers a day and my commute basically pays for itself.",
      ar: "مصاري البنزين كانت تاكل معاشي. تلات ركاب باليوم وصار المشوار يدفع حالو بحالو.",
    },
  },
  {
    name: "Fatima Z.",
    area: { en: "Tyre → Beirut, weekly", ar: "صور ← بيروت، أسبوعياً" },
    img: "https://i.pravatar.cc/96?img=45",
    rating: 5,
    text: {
      en: "The AC filter is not a joke in July. Booked a Corolla with ice-cold AC and slept the whole Khalde jam.",
      ar: "فلتر المكيّف مش مزحة بتموز. حجزت كورولا مكيّفها تلج ونمت كل عجقة خلدة.",
    },
  },
];

export default function Landing() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ rides_today: 0, seats_shared: 0, total_users: 0 });
  const [routes, setRoutes] = useState<PopularRoute[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => setCollapsed(y > 480));

  useEffect(() => {
    api.get<typeof stats>("/stats/today").then(setStats).catch(() => {});
    api.get<PopularRoute[]>("/routes/popular").then(setRoutes).catch(() => {});
  }, []);

  return (
    <div className="bg-limestone">
      {/* ============ HERO ============ */}
      <section className="bg-cedar text-limestone relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 md:px-6 pt-10 md:pt-16 pb-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="font-display font-extrabold text-4xl md:text-6xl leading-[1.05]"
              >
                {t("hero_title")}
                <span className="block text-saffron">{t("hero_title_2")}</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.15 }}
                className="mt-4 text-limestone/80 md:text-lg max-w-md"
              >
                {t("hero_sub")}
              </motion.p>
              {/* Live counter */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="mt-5 inline-flex items-center gap-2 bg-white/10 rounded-full px-4 py-2 text-sm"
              >
                <span className="relative flex w-2.5 h-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-saffron opacity-75" />
                  <span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-saffron" />
                </span>
                <Counter target={stats.rides_today} /> {t("rides_today")}
              </motion.div>
            </div>
            <div className="-mx-2 md:mx-0">
              <RouteRibbon />
            </div>
          </div>

          {/* Search card overlapping the hero edge */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="relative z-10 mt-6 md:-mb-16"
          >
            <SearchBar />
          </motion.div>
        </div>
      </section>

      {/* Collapsed sticky search pill appears after scrolling past the hero */}
      <AnimatePresence>
        {collapsed && (
          <motion.button
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            onClick={() => navigate("/search")}
            className="fixed bottom-24 md:bottom-8 end-4 md:end-8 z-40 bg-saffron text-charcoal rounded-full shadow-card-hover w-14 h-14 flex items-center justify-center"
            aria-label={t("search_cta")}
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle cx="11" cy="11" r="6.5" />
              <path d="m20 20-3.8-3.8" strokeLinecap="round" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>

      {/* ============ STATS ============ */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 pt-12 md:pt-28 pb-4">
        <div className="grid grid-cols-3 gap-3 md:gap-6">
          {[
            { n: stats.total_users * 47 + 1240, label: t("stat_rides") },
            { n: stats.total_users * 12 + 380, label: t("stat_users") },
            { n: stats.seats_shared, label: t("stat_seats") },
          ].map((s, i) => (
            <Reveal key={s.label} delay={i * 0.12}>
              <div className="bg-white rounded-2xl shadow-card p-4 md:p-6 text-center">
                <div className="font-display font-extrabold text-2xl md:text-4xl text-cedar">
                  <Counter target={s.n} />
                </div>
                <div className="text-xs md:text-sm text-charcoal/55 mt-1">{s.label}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-12">
        <Reveal>
          <h2 className="font-display font-bold text-2xl md:text-3xl text-cedar text-center mb-8">
            {t("how_title")}
          </h2>
        </Reveal>
        <motion.div
          className="grid md:grid-cols-3 gap-4 md:gap-6"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          variants={{ show: { transition: { staggerChildren: 0.15 } } }}
        >
          {[
            { icon: "🔍", title: t("how_1_title"), body: t("how_1_body") },
            { icon: "🪑", title: t("how_2_title"), body: t("how_2_body") },
            { icon: "🚗", title: t("how_3_title"), body: t("how_3_body") },
          ].map((card, i) => (
            <motion.div
              key={card.title}
              variants={{
                hidden: { opacity: 0, y: 30 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              }}
              className="bg-white rounded-2xl shadow-card p-6 relative"
            >
              <span className="absolute top-4 end-4 font-display font-extrabold text-4xl text-mist">
                {i + 1}
              </span>
              <div className="text-4xl mb-3">{card.icon}</div>
              <h3 className="font-display font-bold text-lg text-cedar">{card.title}</h3>
              <p className="text-sm text-charcoal/65 mt-2">{card.body}</p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ============ POPULAR ROUTES ============ */}
      {routes.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 md:px-6 pb-12">
          <Reveal>
            <h2 className="font-display font-bold text-2xl md:text-3xl text-cedar text-center mb-8">
              {t("popular_routes")}
            </h2>
          </Reveal>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {routes.map((r, i) => (
              <Reveal key={`${r.from_location}-${r.to_location}`} delay={i * 0.08}>
                <Link
                  to={`/search?from=${encodeURIComponent(r.from_location)}&to=${encodeURIComponent(r.to_location)}`}
                  className="block bg-white hover:bg-cedar group rounded-2xl shadow-card p-4 transition-colors"
                >
                  <div className="font-semibold text-sm group-hover:text-limestone flex items-center gap-1.5">
                    {r.from_location}
                    <span className="text-saffron">⇄</span>
                    {r.to_location}
                  </div>
                  <div className="text-xs text-charcoal/50 group-hover:text-limestone/60 mt-1">
                    {r.rides_count} {t("total_rides")} · ~${r.avg_price_usd.toFixed(1)}
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ============ TESTIMONIALS ============ */}
      <section className="bg-mist/60 py-12">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <Reveal>
            <h2 className="font-display font-bold text-2xl md:text-3xl text-cedar text-center mb-8">
              {t("testimonials_title")}
            </h2>
          </Reveal>
          <div className="grid md:grid-cols-2 gap-4">
            {TESTIMONIALS.map((tm, i) => (
              <Reveal key={tm.name} delay={(i % 2) * 0.12}>
                <figure className="bg-white rounded-2xl shadow-card p-5 h-full">
                  <div className="flex items-center gap-3 mb-3">
                    <img src={tm.img} alt={tm.name} className="w-11 h-11 rounded-full" />
                    <div>
                      <figcaption className="font-semibold text-sm">{tm.name}</figcaption>
                      <div className="text-xs text-charcoal/50">{tm.area[lang]}</div>
                    </div>
                    <div className="ms-auto">
                      <StarRating value={tm.rating} size={13} />
                    </div>
                  </div>
                  <blockquote className="text-sm text-charcoal/75 leading-relaxed">
                    “{tm.text[lang]}”
                  </blockquote>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ DRIVER CTA ============ */}
      <section className="max-w-6xl mx-auto px-4 md:px-6 py-12">
        <Reveal>
          <div className="bg-cedar rounded-3xl p-8 md:p-12 text-center relative overflow-hidden">
            <div className="absolute -top-10 -end-10 w-48 h-48 rounded-full bg-saffron/15" />
            <div className="absolute -bottom-16 -start-10 w-64 h-64 rounded-full bg-coastal/15" />
            <h2 className="font-display font-bold text-2xl md:text-4xl text-limestone relative">
              {t("post_your_ride")}
            </h2>
            <p className="text-limestone/70 mt-2 relative">{t("post_your_ride_sub")}</p>
            <Link
              to="/post-ride"
              className="inline-block mt-6 bg-saffron hover:bg-saffron-light text-charcoal font-bold rounded-full px-8 py-3 transition-colors relative"
            >
              {t("nav_post")} →
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ============ FOOTER ============ */}
      <Footer />
    </div>
  );
}

function Footer() {
  const { t, lang, setLang } = useI18n();
  return (
    <footer className="bg-cedar-dark text-limestone/60 py-10">
      <div className="max-w-6xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
        <div>
          <span className="font-display font-bold text-limestone text-lg">
            {t("appName")} <span className="text-saffron font-arabic">طريق</span>
          </span>
          <p className="mt-1">{t("tagline")} 🇱🇧</p>
        </div>
        <button
          onClick={() => setLang(lang === "en" ? "ar" : "en")}
          className="border border-limestone/30 rounded-full px-4 py-1.5 hover:border-saffron transition-colors"
        >
          <span className={lang === "en" ? "text-saffron font-semibold" : ""}>English</span>
          <span className="mx-2 opacity-40">|</span>
          <span className={`font-arabic ${lang === "ar" ? "text-saffron font-semibold" : ""}`}>
            العربية
          </span>
        </button>
      </div>
    </footer>
  );
}

// Count-up number used for the live counters
function Counter({ target }: { target: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (target === 0) return;
    const duration = 1200;
    const start = performance.now();
    let raf: number;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{n.toLocaleString()}</>;
}
