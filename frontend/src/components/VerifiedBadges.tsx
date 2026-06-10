import { useI18n } from "../i18n/I18nContext";
import { UserBrief } from "../types";

const Check = () => (
  <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5">
    <path d="M2 6.5 4.8 9 10 3.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function VerifiedBadges({ user, compact = false }: { user: UserBrief; compact?: boolean }) {
  const { t } = useI18n();
  const badges = [
    { ok: user.verified_phone, label: t("verified_phone"), icon: "📱" },
    { ok: user.verified_id, label: t("verified_id"), icon: "🪪" },
    { ok: user.verified_facebook, label: t("verified_facebook"), icon: "👥" },
  ].filter((b) => b.ok);

  if (badges.length === 0) return null;

  if (compact) {
    return (
      <span className="inline-flex items-center gap-0.5 text-cedar" title={badges.map((b) => b.label).join(", ")}>
        <span className="bg-cedar text-limestone rounded-full p-0.5">
          <Check />
        </span>
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map((b) => (
        <span
          key={b.label}
          className="inline-flex items-center gap-1 text-xs font-medium bg-cedar/10 text-cedar px-2 py-1 rounded-full"
        >
          <span className="bg-cedar text-limestone rounded-full p-0.5">
            <Check />
          </span>
          {b.label}
        </span>
      ))}
    </div>
  );
}
