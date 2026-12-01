import { useEffect, useState } from "react";
import { config } from "../data/config";
import { localStore } from "../data/db";
import { t, type I18nKey } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./AboutPage.css";

export function AboutPage() {
  const lang = useSessionStore((s) => s.lang);
  const [awaitingCount, setAwaitingCount] = useState(0);

  useEffect(() => {
    localStore
      .listFeedback()
      .then((items) => setAwaitingCount(items.length))
      .catch(() => setAwaitingCount(0));
  }, []);

  return (
    <section className="about-page">
      <div className="about-surface">
        <h1>{t("route.about.heading", lang)}</h1>

        <div className="about-section">
          <h2>{t("about.intendedHeading", lang)}</h2>
          <p>{t("about.intendedBody", lang)}</p>
        </div>

        <div className="about-section">
          <h2>{t("about.simulatedHeading", lang)}</h2>
          <p>{t("about.simulatedBody", lang)}</p>
        </div>

        <div className="about-section">
          <h2>{t("about.termsHeading", lang)}</h2>
          <p>{t("about.termsEpistemic", lang)}</p>
          <p>{t("about.termsAleatoric", lang)}</p>
        </div>

        <div className="about-section">
          <h2>{t("about.thresholdsHeading", lang)}</h2>
          <dl className="about-dl">
            <dt>{t("about.deferLabel", lang)}</dt>
            <dd className="num">{config.thresholds.deferThreshold}</dd>
            <dt>{t("about.coverageLabel", lang)}</dt>
            <dd className="num">
              {Math.round(config.thresholds.defaultCoverage * 100)}%
            </dd>
            <dt>{t("about.linkWeightLabel", lang)}</dt>
            <dd className="num">{config.thresholds.attentionLinkMinWeight}</dd>
            <dt>{t("about.viewsLabel", lang)}</dt>
            <dd>
              {config.requiredViews
                .map((rv) => t(rv.labelKey as I18nKey, lang))
                .join(", ")}
            </dd>
          </dl>
        </div>

        <div className="about-section">
          <h2>{t("about.localHeading", lang)}</h2>
          <p>{t("about.localBody", lang)}</p>
          <p className="num">
            {t("feedback.awaitingCount", lang, { count: awaitingCount })}
          </p>
        </div>

        <div className="about-section">
          <h2>{t("about.limitationsHeading", lang)}</h2>
          <ul className="about-list">
            <li>{t("about.limitations1", lang)}</li>
            <li>{t("about.limitations2", lang)}</li>
            <li>{t("about.limitations3", lang)}</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
