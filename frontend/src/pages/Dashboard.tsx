import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { api } from "../lib/api";
import { Booking, Review, RidePost } from "../types";
import { formatDateTime, formatUSD, formatLBP } from "../lib/format";
import StarRating from "../components/StarRating";

type Tab = "rides" | "posts" | "earnings" | "reviews";

export default function Dashboard() {
  const { t, lang } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("rides");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [posts, setPosts] = useState<RidePost[]>([]);
  const [received, setReceived] = useState<Review[]>([]);
  const [given, setGiven] = useState<Review[]>([]);

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    api.get<Booking[]>("/bookings/mine").then(setBookings).catch(() => {});
    api.get<RidePost[]>("/rides/mine/posts").then(setPosts).catch(() => {});
    api.get<Review[]>(`/users/${user.id}/reviews`).then(setReceived).catch(() => {});
    api.get<Review[]>(`/users/${user.id}/reviews/given`).then(setGiven).catch(() => {});
  }, [user]);

  const tabs: { key: Tab; label: string }[] = [
    { key: "rides", label: t("tab_my_rides") },
    { key: "posts", label: t("tab_my_posts") },
    { key: "earnings", label: t("tab_earnings") },
    { key: "reviews", label: t("tab_reviews") },
  ];

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8">
      <div className="flex items-center gap-4 mb-6">
        <img src={user.profile_pic} alt="" className="w-14 h-14 rounded-full ring-2 ring-saffron" />
        <div>
          <h1 className="font-display font-bold text-2xl text-cedar">{t("dash_title")}</h1>
          <p className="text-sm text-charcoal/55">{user.name}</p>
        </div>
      </div>

      {/* Tabs with sliding underline indicator (spec: animation #8) */}
      <div className="relative flex gap-1 border-b border-charcoal/10 mb-6 overflow-x-auto no-scrollbar">
        {tabs.map((tb) => (
          <button
            key={tb.key}
            onClick={() => setTab(tb.key)}
            className={`relative px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === tb.key ? "text-cedar" : "text-charcoal/45 hover:text-charcoal/70"
            }`}
          >
            {tb.label}
            {tab === tb.key && (
              <motion.span
                layoutId="tab-underline"
                className="absolute bottom-0 inset-x-2 h-[3px] rounded-full bg-saffron"
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          {tab === "rides" && <MyRides bookings={bookings} />}
          {tab === "posts" && <MyPosts posts={posts} onChange={setPosts} />}
          {tab === "earnings" && <Earnings posts={posts} />}
          {tab === "reviews" && <Reviews received={received} given={given} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const map: Record<string, string> = {
    pending: "bg-saffron/20 text-charcoal",
    confirmed: "bg-cedar/15 text-cedar",
    cancelled: "bg-red-100 text-red-600",
    active: "bg-cedar/15 text-cedar",
    full: "bg-coastal/15 text-coastal",
    completed: "bg-mist text-charcoal/60",
  };
  return (
    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${map[status] ?? "bg-mist"}`}>
      {t(`status_${status}` as "status_pending")}
    </span>
  );
}

function MyRides({ bookings }: { bookings: Booking[] }) {
  const { t, lang } = useI18n();
  const now = Date.now();
  const upcoming = bookings.filter((b) => new Date(b.ride.departure_time).getTime() >= now);
  const past = bookings.filter((b) => new Date(b.ride.departure_time).getTime() < now);

  if (bookings.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-card p-10 text-center text-charcoal/60">
        <div className="text-4xl mb-2">🎫</div>
        {t("no_bookings")}{" "}
        <Link to="/search" className="text-coastal underline">
          {t("nav_search")}
        </Link>
      </div>
    );
  }

  const Section = ({ title, items }: { title: string; items: Booking[] }) =>
    items.length === 0 ? null : (
      <div className="mb-6">
        <h3 className="text-xs font-bold uppercase tracking-wide text-charcoal/45 mb-2">{title}</h3>
        <div className="space-y-2">
          {items.map((b) => (
            <Link
              key={b.id}
              to={`/rides/${b.ride.id}`}
              className="flex items-center gap-3 bg-white rounded-2xl shadow-card p-4 hover:shadow-card-hover transition-shadow"
            >
              <img src={b.ride.driver.profile_pic} alt="" className="w-10 h-10 rounded-full" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">
                  {b.ride.from_location} → {b.ride.to_location}
                </div>
                <div className="text-xs text-charcoal/55">
                  {formatDateTime(b.ride.departure_time, lang)} · {b.seats.length} 💺 ·{" "}
                  {b.pickup_waypoint}
                </div>
              </div>
              <StatusBadge status={b.status} />
            </Link>
          ))}
        </div>
      </div>
    );

  return (
    <div>
      <Section title={t("upcoming")} items={upcoming} />
      <Section title={t("past")} items={past} />
    </div>
  );
}

function MyPosts({ posts, onChange }: { posts: RidePost[]; onChange: (p: RidePost[]) => void }) {
  const { t, lang } = useI18n();

  const decide = async (bookingId: number, status: "confirmed" | "cancelled") => {
    const updated = await api.put<Booking>(`/bookings/${bookingId}/status`, { status });
    onChange(
      posts.map((p) => ({
        ...p,
        requests: p.requests.map((r) => (r.id === bookingId ? updated : r)),
      }))
    );
  };

  if (posts.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-card p-10 text-center text-charcoal/60">
        <div className="text-4xl mb-2">🚗</div>
        {t("no_posts")}{" "}
        <Link to="/post-ride" className="text-coastal underline">
          {t("nav_post")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {posts.map(({ ride, requests }) => (
        <div key={ride.id} className="bg-white rounded-2xl shadow-card p-4">
          <div className="flex items-center justify-between gap-3">
            <Link to={`/rides/${ride.id}`} className="font-semibold text-sm hover:text-cedar">
              {ride.from_location} → {ride.to_location}
              <span className="block text-xs font-normal text-charcoal/55">
                {formatDateTime(ride.departure_time, lang)} · {ride.available_seats}/
                {ride.total_seats} {t("seats_left")}
              </span>
            </Link>
            <StatusBadge status={ride.status} />
          </div>
          {requests.length > 0 && (
            <div className="mt-3 border-t border-charcoal/8 pt-3 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-charcoal/45">
                {t("booking_requests")} ({requests.length})
              </div>
              {requests.map((r) => (
                <div key={r.id} className="flex items-center gap-2.5">
                  <img src={r.passenger.profile_pic} alt="" className="w-8 h-8 rounded-full" />
                  <div className="flex-1 text-sm">
                    <span className="font-medium">{r.passenger.name}</span>
                    <span className="text-charcoal/50 text-xs ms-2">
                      {r.seats.length} 💺 · {r.pickup_waypoint}
                    </span>
                  </div>
                  {r.status === "pending" ? (
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => decide(r.id, "confirmed")}
                        className="bg-cedar text-limestone text-xs font-bold rounded-lg px-3 py-1.5"
                      >
                        {t("approve")}
                      </button>
                      <button
                        onClick={() => decide(r.id, "cancelled")}
                        className="bg-mist text-charcoal/70 text-xs font-bold rounded-lg px-3 py-1.5"
                      >
                        {t("decline")}
                      </button>
                    </div>
                  ) : (
                    <StatusBadge status={r.status} />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Earnings({ posts }: { posts: RidePost[] }) {
  const { t, lang } = useI18n();

  const { weekly, weekTotal, monthTotal } = useMemo(() => {
    const now = new Date();
    const days: { day: string; usd: number }[] = [];
    let weekTotal = 0;
    let monthTotal = 0;
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      days.push({
        day: d.toLocaleDateString(lang === "ar" ? "ar-LB" : "en-US", { weekday: "short" }),
        usd: 0,
      });
    }
    for (const { ride, requests } of posts) {
      for (const r of requests) {
        if (r.status !== "confirmed") continue;
        const amount = ride.price_usd * r.seats.length;
        const when = new Date(ride.departure_time);
        const ageDays = Math.floor((now.getTime() - when.getTime()) / 86400000);
        if (ageDays >= 0 && ageDays <= 6) {
          days[6 - ageDays].usd += amount;
          weekTotal += amount;
        }
        if (ageDays >= 0 && ageDays <= 30) monthTotal += amount;
        // future confirmed bookings count toward the month projection
        if (ageDays < 0 && ageDays >= -30) monthTotal += amount;
      }
    }
    return { weekly: days, weekTotal, monthTotal };
  }, [posts, lang]);

  const rate = 89500;

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 mb-5">
        {[
          { label: t("earnings_week"), usd: weekTotal },
          { label: t("earnings_month"), usd: monthTotal },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl shadow-card p-5">
            <div className="text-xs text-charcoal/50">{s.label}</div>
            <div className="font-display font-extrabold text-2xl text-cedar mt-1">
              {formatUSD(s.usd, lang)}
            </div>
            <div className="text-xs text-charcoal/45">
              {formatLBP(Math.round((s.usd * rate) / 1000) * 1000, lang)}
            </div>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-2xl shadow-card p-5 h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weekly}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8EDF2" />
            <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#9b968c" />
            <YAxis tick={{ fontSize: 11 }} stroke="#9b968c" />
            <Tooltip
              formatter={(v: number) => [`$${v.toFixed(1)}`, "USD"]}
              contentStyle={{ borderRadius: 12, border: "1px solid #E8EDF2" }}
            />
            <Bar dataKey="usd" fill="#1A4731" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Reviews({ received, given }: { received: Review[]; given: Review[] }) {
  const { t, lang } = useI18n();
  const [which, setWhich] = useState<"received" | "given">("received");
  const list = which === "received" ? received : given;

  return (
    <div>
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setWhich("received")}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
            which === "received" ? "bg-cedar text-limestone" : "bg-white shadow-card"
          }`}
        >
          {t("reviews_received")} ({received.length})
        </button>
        <button
          onClick={() => setWhich("given")}
          className={`px-4 py-1.5 rounded-full text-sm font-semibold ${
            which === "given" ? "bg-cedar text-limestone" : "bg-white shadow-card"
          }`}
        >
          {t("reviews_given")} ({given.length})
        </button>
      </div>
      {list.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-card p-10 text-center text-charcoal/60">
          {t("no_reviews")}
        </div>
      ) : (
        <div className="space-y-2">
          {list.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl shadow-card p-4 flex gap-3">
              <img src={r.reviewer.profile_pic} alt="" className="w-10 h-10 rounded-full" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{r.reviewer.name}</span>
                  <StarRating value={r.rating} size={12} />
                </div>
                <p className="text-sm text-charcoal/70 mt-1">{r.comment}</p>
                {r.tags.length > 0 && (
                  <div className="flex gap-1.5 mt-1.5">
                    {r.tags.map((tag) => (
                      <span key={tag} className="text-[10px] bg-mist rounded-full px-2 py-0.5">
                        {t(`rating_${tag}` as "rating_punctuality")}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
