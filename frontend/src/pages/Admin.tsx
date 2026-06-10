import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";
import { api } from "../lib/api";
import { Ride, UserBrief } from "../types";
import { formatDateTime } from "../lib/format";

interface Overview {
  total_rides: number;
  total_users: number;
  total_bookings: number;
  active_rides: number;
  route_heatmap: { from_location: string; to_location: string; count: number }[];
  recent_users: UserBrief[];
}

export default function Admin() {
  const { t, lang } = useI18n();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [rides, setRides] = useState<Ride[]>([]);
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    api
      .get<Overview>("/admin/overview")
      .then(setOverview)
      .catch(() => setForbidden(true));
    api.get<Ride[]>("/admin/rides").then(setRides).catch(() => {});
  }, [user]);

  const cancelRide = async (id: number) => {
    const updated = await api.put<Ride>(`/admin/rides/${id}`, { status: "cancelled" });
    setRides((rs) => rs.map((r) => (r.id === id ? updated : r)));
  };

  if (forbidden) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center text-charcoal/60">
        <div className="text-5xl mb-3">🔒</div>
        Admin access required.
      </div>
    );
  }
  if (!overview) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="bg-white/60 rounded-2xl h-64 animate-pulse" />
      </div>
    );
  }

  const maxCount = Math.max(...overview.route_heatmap.map((r) => r.count), 1);

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 py-8">
      <h1 className="font-display font-bold text-2xl text-cedar mb-6">{t("admin_title")}</h1>

      {/* Overview stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { label: t("admin_total_rides"), n: overview.total_rides },
          { label: t("admin_active_rides"), n: overview.active_rides },
          { label: t("admin_total_users"), n: overview.total_users },
          { label: t("admin_total_bookings"), n: overview.total_bookings },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="bg-white rounded-2xl shadow-card p-4"
          >
            <div className="font-display font-extrabold text-3xl text-cedar">{s.n}</div>
            <div className="text-xs text-charcoal/55 mt-0.5">{s.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-5 mb-8 items-start">
        {/* Route heatmap */}
        <div className="bg-white rounded-2xl shadow-card p-5">
          <h2 className="font-display font-bold text-cedar mb-4">{t("admin_heatmap")}</h2>
          <div className="space-y-2.5">
            {overview.route_heatmap.map((r) => (
              <div key={`${r.from_location}-${r.to_location}`} className="text-sm">
                <div className="flex justify-between mb-1">
                  <span className="font-medium">
                    {r.from_location} → {r.to_location}
                  </span>
                  <span className="text-charcoal/50">{r.count}</span>
                </div>
                <div className="h-2.5 bg-mist rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(r.count / maxCount) * 100}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, #1A4731, ${
                        r.count / maxCount > 0.6 ? "#F0A500" : "#2A6B4A"
                      })`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent users */}
        <div className="bg-white rounded-2xl shadow-card p-5">
          <h2 className="font-display font-bold text-cedar mb-4">{t("admin_recent_users")}</h2>
          <div className="space-y-2">
            {overview.recent_users.map((u) => (
              <Link
                key={u.id}
                to={`/profile/${u.id}`}
                className="flex items-center gap-3 hover:bg-mist/60 rounded-xl p-2 transition-colors"
              >
                <img src={u.profile_pic} alt="" className="w-9 h-9 rounded-full" />
                <span className="text-sm font-medium flex-1">{u.name}</span>
                <span className="text-xs text-charcoal/45">
                  ★ {u.rating.toFixed(1)} · {u.rides_count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Ride moderation */}
      <div className="bg-white rounded-2xl shadow-card p-5">
        <h2 className="font-display font-bold text-cedar mb-4">{t("admin_rides")}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start text-xs uppercase tracking-wide text-charcoal/45 border-b border-charcoal/10">
                <th className="text-start py-2 pe-3">#</th>
                <th className="text-start py-2 pe-3">Route</th>
                <th className="text-start py-2 pe-3">Driver</th>
                <th className="text-start py-2 pe-3">{t("departs")}</th>
                <th className="text-start py-2 pe-3">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rides.map((r) => (
                <tr key={r.id} className="border-b border-charcoal/5 hover:bg-mist/40">
                  <td className="py-2.5 pe-3 text-charcoal/45">{r.id}</td>
                  <td className="py-2.5 pe-3 font-medium">
                    <Link to={`/rides/${r.id}`} className="hover:text-cedar">
                      {r.from_location} → {r.to_location}
                    </Link>
                  </td>
                  <td className="py-2.5 pe-3">{r.driver.name}</td>
                  <td className="py-2.5 pe-3 text-charcoal/60">
                    {formatDateTime(r.departure_time, lang)}
                  </td>
                  <td className="py-2.5 pe-3">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        r.status === "active"
                          ? "bg-cedar/15 text-cedar"
                          : r.status === "cancelled"
                            ? "bg-red-100 text-red-600"
                            : "bg-mist text-charcoal/60"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-2.5 text-end">
                    {r.status === "active" && (
                      <button
                        onClick={() => cancelRide(r.id)}
                        className="text-xs text-red-600 hover:bg-red-50 rounded-lg px-2.5 py-1.5 font-semibold"
                      >
                        {t("cancel_ride")}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
