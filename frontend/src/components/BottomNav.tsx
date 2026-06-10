import { NavLink } from "react-router-dom";
import { useI18n } from "../i18n/I18nContext";
import { useAuth } from "../hooks/useAuth";

const icons = {
  home: (
    <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" strokeWidth="2" />
      <path d="m20 20-3.8-3.8" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  post: (
    <>
      <circle cx="12" cy="12" r="9" strokeWidth="2" />
      <path d="M12 8v8M8 12h8" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  messages: (
    <path
      d="M21 12c0 4-4 7-9 7-1.2 0-2.4-.2-3.4-.5L4 20l1.2-3.2C4.5 15.5 4 13.8 4 12c0-4 3.6-7 8-7s9 3 9 7Z"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="3.5" strokeWidth="2" />
      <path d="M5 20c.8-3.2 3.6-5 7-5s6.2 1.8 7 5" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
};

export default function BottomNav() {
  const { t } = useI18n();
  const { user } = useAuth();

  const items = [
    { to: "/", label: t("nav_home"), icon: icons.home, end: true },
    { to: "/search", label: t("nav_search"), icon: icons.search },
    { to: "/post-ride", label: t("nav_post"), icon: icons.post },
    { to: "/messages", label: t("nav_messages"), icon: icons.messages },
    {
      to: user ? `/profile/${user.id}` : "/login",
      label: t("nav_profile"),
      icon: icons.profile,
    },
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-charcoal/10 shadow-[0_-2px_12px_rgba(28,28,30,0.08)]">
      <div className="grid grid-cols-5">
        {items.map((item) => (
          <NavLink
            key={item.to + item.label}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${
                isActive ? "text-cedar" : "text-charcoal/50"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  className={`w-6 h-6 ${isActive ? "text-saffron" : ""}`}
                >
                  {item.icon}
                </svg>
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
