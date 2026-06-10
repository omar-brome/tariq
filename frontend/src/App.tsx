import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import BottomNav from "./components/BottomNav";
import { useI18n } from "./i18n/I18nContext";

export default function App() {
  const { pathname } = useLocation();
  const { t } = useI18n();
  const isLanding = pathname === "/";

  return (
    <div className="min-h-screen flex flex-col bg-limestone">
      <Navbar transparent={isLanding} />
      <main className="flex-1 pb-20 md:pb-0">
        <Outlet />
      </main>
      {!isLanding && (
        <footer className="hidden md:block bg-cedar text-limestone/70 text-sm py-6 mt-12">
          <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
            <span className="font-display font-bold text-limestone">
              {t("appName")} <span className="text-saffron">طريق</span>
            </span>
            <span>{t("tagline")}</span>
          </div>
        </footer>
      )}
      <BottomNav />
    </div>
  );
}
