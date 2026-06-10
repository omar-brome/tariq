import { useI18n } from "../i18n/I18nContext";
import { formatLBP, formatUSD } from "../lib/format";

// Dual-currency display: USD prominent, LBP underneath (Lebanon context).
export default function PriceTag({
  usd,
  lbp,
  size = "md",
}: {
  usd: number;
  lbp: number;
  size?: "md" | "lg";
}) {
  const { lang, t } = useI18n();
  return (
    <div className="text-end leading-tight">
      <div
        className={`font-display font-bold text-cedar ${size === "lg" ? "text-3xl" : "text-xl"}`}
      >
        {formatUSD(usd, lang)}
      </div>
      <div className="text-xs text-charcoal/60">{formatLBP(lbp, lang)}</div>
      <div className="text-[10px] uppercase tracking-wide text-charcoal/40">{t("per_seat")}</div>
    </div>
  );
}
