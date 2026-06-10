import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { useI18n } from "../i18n/I18nContext";
import { api } from "../lib/api";
import { Review, UserFull } from "../types";
import StarRating from "../components/StarRating";
import VerifiedBadges from "../components/VerifiedBadges";
import Reveal from "../components/Reveal";
import { formatDate } from "../lib/format";

export default function Profile() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const [profile, setProfile] = useState<UserFull | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);

  useEffect(() => {
    if (!id) return;
    api.get<UserFull>(`/users/${id}/profile`).then(setProfile).catch(() => {});
    api.get<Review[]>(`/users/${id}/reviews`).then(setReviews).catch(() => {});
  }, [id]);

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="bg-white/60 rounded-2xl h-64 animate-pulse" />
      </div>
    );
  }

  const dims = [
    { key: "punctuality", label: t("rating_punctuality"), icon: "⏱" },
    { key: "cleanliness", label: t("rating_cleanliness"), icon: "✨" },
    { key: "communication", label: t("rating_communication"), icon: "💬" },
    { key: "driving", label: t("rating_driving"), icon: "🚗" },
  ] as const;

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8">
      {/* Header card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl shadow-card p-6 md:p-8"
      >
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-start">
          <img
            src={profile.profile_pic}
            alt={profile.name}
            className="w-24 h-24 rounded-full object-cover ring-4 ring-saffron"
          />
          <div className="flex-1">
            <h1 className="font-display font-bold text-2xl text-cedar">{profile.name}</h1>
            <div className="flex items-center justify-center sm:justify-start gap-2 mt-1">
              <StarRating value={profile.rating} size={16} />
              <span className="font-bold">{profile.rating.toFixed(1)}</span>
              <span className="text-sm text-charcoal/50">
                · {profile.rides_count} {t("total_rides")} · {profile.reviews_count} {t("reviews")}
              </span>
            </div>
            <p className="text-xs text-charcoal/45 mt-1">
              {t("member_since")} {formatDate(profile.created_at, lang)}
            </p>
            {profile.bio && <p className="text-sm text-charcoal/70 mt-2">{profile.bio}</p>}
            <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <VerifiedBadges user={profile} />
            </div>
            {profile.mutual_friends > 0 && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-coastal bg-coastal/8 rounded-full px-3 py-1">
                👥 {profile.mutual_friends} {t("mutual_friends")}
              </div>
            )}
            {profile.car_model && (
              <div className="mt-2 text-sm text-charcoal/60">
                🚘 {profile.car_model}
                {profile.car_color ? `, ${profile.car_color}` : ""}
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Rating breakdown */}
      <Reveal className="mt-5">
        <div className="bg-white rounded-2xl shadow-card p-5 md:p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {dims.map((d, i) => {
              const v = profile.rating_breakdown?.[d.key] ?? profile.rating;
              return (
                <div key={d.key} className="text-center">
                  <div className="text-xl">{d.icon}</div>
                  <div className="font-display font-bold text-lg text-cedar">{v.toFixed(1)}</div>
                  <div className="h-1.5 bg-mist rounded-full overflow-hidden mt-1">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${(v / 5) * 100}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, delay: i * 0.1 }}
                      className="h-full bg-saffron rounded-full"
                    />
                  </div>
                  <div className="text-[11px] text-charcoal/50 mt-1">{d.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </Reveal>

      {/* Reviews with scroll-reveal */}
      <h2 className="font-display font-bold text-xl text-cedar mt-8 mb-4">
        {t("reviews")} ({reviews.length})
      </h2>
      <div className="space-y-3">
        {reviews.length === 0 && (
          <div className="bg-white rounded-2xl shadow-card p-8 text-center text-charcoal/55">
            {t("no_reviews")}
          </div>
        )}
        {reviews.map((r, i) => (
          <Reveal key={r.id} delay={Math.min(i * 0.06, 0.3)}>
            <div className="bg-white rounded-2xl shadow-card p-4 flex gap-3">
              <img src={r.reviewer.profile_pic} alt="" className="w-10 h-10 rounded-full" />
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm">{r.reviewer.name}</span>
                  <StarRating value={r.rating} size={12} />
                  <span className="text-xs text-charcoal/40 ms-auto">
                    {formatDate(r.created_at, lang)}
                  </span>
                </div>
                <p className="text-sm text-charcoal/75 mt-1.5">{r.comment}</p>
                {r.tags.length > 0 && (
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {r.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] bg-cedar/8 text-cedar font-medium rounded-full px-2 py-0.5"
                      >
                        {t(`rating_${tag}` as "rating_punctuality")}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
