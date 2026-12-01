import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { t } from "../../i18n/t";
import { useSessionStore } from "../../state/useSessionStore";
import { LanguageSwitch } from "./LanguageSwitch";
import "./AppShell.css";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const lang = useSessionStore((s) => s.lang);
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <NavLink to="/" className="brand-link">
            {t("app.title", lang)}
          </NavLink>
          <nav className="topbar-nav" aria-label="Primary">
            <NavLink to="/" end>
              {t("nav.visits", lang)}
            </NavLink>
            <NavLink to="/evaluation">{t("nav.evaluation", lang)}</NavLink>
            <NavLink to="/about">{t("nav.about", lang)}</NavLink>
          </nav>
        </div>
        <LanguageSwitch />
      </header>

      <div className="synthetic-banner" role="note">
        <svg
          className="synthetic-banner-icon"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
          <line x1="8" y1="7" x2="8" y2="11.5" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="4.5" r="1" fill="currentColor" />
        </svg>
        <span>{t("banner.synthetic", lang)}</span>
      </div>

      <main className="app-main">{children}</main>

      <footer className="app-footer">
        <span>{t("footer.localData", lang)}</span>
        <span>{online ? t("footer.online", lang) : t("footer.offline", lang)}</span>
      </footer>
    </div>
  );
}
