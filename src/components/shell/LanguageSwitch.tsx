import { t } from "../../i18n/t";
import { useSessionStore } from "../../state/useSessionStore";

export function LanguageSwitch() {
  const lang = useSessionStore((s) => s.lang);
  const setLang = useSessionStore((s) => s.setLang);

  return (
    <div
      className="lang-switch"
      role="group"
      aria-label={t("lang.switchLabel", lang)}
    >
      <button
        type="button"
        className={`lang-switch-btn${lang === "en" ? " is-active" : ""}`}
        aria-pressed={lang === "en"}
        lang="en"
        onClick={() => setLang("en")}
      >
        English
      </button>
      <button
        type="button"
        className={`lang-switch-btn${lang === "hi" ? " is-active" : ""}`}
        aria-pressed={lang === "hi"}
        lang="hi"
        onClick={() => setLang("hi")}
      >
        हिन्दी
      </button>
    </div>
  );
}
