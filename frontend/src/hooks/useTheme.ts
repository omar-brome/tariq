import { useEffect, useState } from "react";

export type Theme = "light" | "dark";

// index.html applies the saved theme before first paint; this hook just
// keeps <html class="dark"> and localStorage in sync with the toggle.
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("dark") ? "dark" : "light"
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("tariq_theme", theme);
  }, [theme]);

  return [theme, () => setTheme((t) => (t === "dark" ? "light" : "dark"))];
}
