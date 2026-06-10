// Dual-currency + date formatting helpers, Lebanon-aware.

export function formatLBP(amount: number, lang: "en" | "ar"): string {
  const n = new Intl.NumberFormat(lang === "ar" ? "ar-LB" : "en-US", {
    maximumFractionDigits: 0,
  }).format(amount);
  return lang === "ar" ? `${n} ل.ل` : `${n} LBP`;
}

export function formatUSD(amount: number, lang: "en" | "ar"): string {
  const n = new Intl.NumberFormat(lang === "ar" ? "ar-LB" : "en-US", {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
  return `$${n}`;
}

export function formatTime(iso: string, lang: "en" | "ar"): string {
  return new Date(iso).toLocaleTimeString(lang === "ar" ? "ar-LB" : "en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDate(iso: string, lang: "en" | "ar"): string {
  return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-LB" : "en-US", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

export function formatDateTime(iso: string, lang: "en" | "ar"): string {
  return `${formatDate(iso, lang)} · ${formatTime(iso, lang)}`;
}

export function timeAgo(iso: string, lang: "en" | "ar"): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  const rtf = new Intl.RelativeTimeFormat(lang === "ar" ? "ar" : "en", { numeric: "auto" });
  if (mins < 60) return rtf.format(-mins, "minute");
  const hours = Math.floor(mins / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  return rtf.format(-Math.floor(hours / 24), "day");
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}
