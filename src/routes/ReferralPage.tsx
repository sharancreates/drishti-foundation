import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { VisitStepStrip } from "../components/shell/VisitStepStrip";
import { staticSource } from "../data/adapter";
import { config } from "../data/config";
import { localStore } from "../data/db";
import { evaluateTriage } from "../data/rules";
import type { Finding, SymptomKey, VisitDetail } from "../data/types";
import { t, type I18nKey, type Lang } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./ReferralPage.css";

const SYMPTOM_KEYS: SymptomKey[] = [
  "dysmenorrhea",
  "deep_dyspareunia",
  "chronic_pelvic_pain",
  "painful_bowel_movements",
  "urinary_symptoms_cyclical",
  "trouble_conceiving",
];

function ReferralColumn({
  visit,
  blockLang,
  todayStr,
}: {
  visit: VisitDetail;
  blockLang: Lang;
  todayStr: string;
}) {
  const read = visit.reads.image;
  const limitedImage = visit.imageNote.toLowerCase().includes("limited image");
  const calls = Object.fromEntries(
    config.findings.map((f) => [f, read.findings[f].call])
  ) as Record<Finding, "present" | "absent" | "unclear">;
  const triage = evaluateTriage({
    quality: visit.scan.quality,
    calls,
    uncertainty: read.uncertainty,
    limitedImage,
  });

  const repFrames = visit.scan.frames.slice(0, 2);

  return (
    <div lang={blockLang}>
      <h2>{t("route.referral.heading", blockLang)}</h2>

      <div className="referral-block">
        <h3>{t("referral.patientBasics", blockLang)}</h3>
        <dl className="referral-dl">
          <dt>{t("visits.col.visit", blockLang)}</dt>
          <dd className="num">{visit.id}</dd>
          <dt>{t("visits.col.age", blockLang)}</dt>
          <dd className="num">{visit.intake.age}</dd>
          <dt>{t("referral.date", blockLang)}</dt>
          <dd className="num">{todayStr}</dd>
          <dt>{t("referral.cycle", blockLang)}</dt>
          <dd>{t(`intake.cycle.${visit.intake.cycle}` as I18nKey, blockLang)}</dd>
          <dt>{t("referral.painScore", blockLang)}</dt>
          <dd className="num">{visit.intake.painScore} / 10</dd>
        </dl>
      </div>

      <div className="referral-block">
        <h3>{t("result.triageHeading", blockLang)}</h3>
        <p className="referral-triage-line">
          {t(`result.action.${triage.value}` as I18nKey, blockLang)}
        </p>
        <p>{t(triage.reasonKey as I18nKey, blockLang)}</p>
      </div>

      <div className="referral-block">
        <h3>{t("intake.symptoms", blockLang)}</h3>
        <dl className="referral-dl">
          {SYMPTOM_KEYS.map((sk) => (
            <div key={sk} style={{ display: "contents" }}>
              <dt>{t(`symptom.${sk}` as I18nKey, blockLang)}</dt>
              <dd>
                {t(`intake.severity.${visit.intake.symptoms[sk]}` as I18nKey, blockLang)}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="referral-block">
        <h3>{t("result.findingsHeading", blockLang)}</h3>
        <dl className="referral-dl">
          {config.findings.map((f) => {
            const item = read.findings[f];
            return (
              <div key={f} style={{ display: "contents" }}>
                <dt>{t(`finding.${f}` as I18nKey, blockLang)}</dt>
                <dd className="num">
                  {t(`call.${item.call}` as I18nKey, blockLang)} ({item.p.toFixed(2)},{" "}
                  {item.lo.toFixed(2)}–{item.hi.toFixed(2)})
                </dd>
              </div>
            );
          })}
        </dl>
      </div>

      <div className="referral-block">
        <h3>{t("result.uncertaintyHeading", blockLang)}</h3>
        <p className="num">
          {t("result.gapLine", blockLang, {
            val: read.uncertainty.epistemic.toFixed(2),
            meaning:
              read.uncertainty.epistemic >= 0.3
                ? t("result.gapHigh", blockLang)
                : t("result.gapLow", blockLang),
          })}
        </p>
        <p className="num">
          {t("result.ambiguityLine", blockLang, {
            val: read.uncertainty.aleatoric.toFixed(2),
            meaning:
              read.uncertainty.aleatoric >= 0.3
                ? t("result.ambiguityHigh", blockLang)
                : t("result.ambiguityLow", blockLang),
          })}
        </p>
      </div>

      <div className="referral-block">
        <h3>{t("referral.imageQuality", blockLang)}</h3>
        <p>{visit.imageNote}</p>
      </div>

      <div className="referral-block">
        <h3>{t("referral.representativeFrames", blockLang)}</h3>
        <div className="referral-frames-grid">
          {repFrames.map((fr, idx) => (
            <img key={fr.src + idx} src={fr.src} alt={`${visit.id} frame ${idx + 1}`} />
          ))}
        </div>
      </div>

      <div className="referral-footer-note">
        <p>{t("referral.disclaimer", blockLang)}</p>
        <p>{t("footer.localData", blockLang)}</p>
      </div>
    </div>
  );
}

export function ReferralPage() {
  const { id = "SR-0001" } = useParams();
  const lang = useSessionStore((s) => s.lang);
  const navigate = useNavigate();

  const [visit, setVisit] = useState<VisitDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [mobileBlockLang, setMobileBlockLang] = useState<Lang>(lang);

  useEffect(() => {
    setMobileBlockLang(lang);
  }, [lang]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const local = await localStore.getVisit(id).catch(() => undefined);
        const data = local ?? (await staticSource.getVisit(id));
        if (!cancelled) setVisit(data);
      } catch {
        if (!cancelled) setNotFound(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (notFound) {
    return (
      <section className="placeholder-page">
        <h1>{t("scan.notFound", lang, { id })}</h1>
        <Link to="/" className="btn-secondary">
          {t("scan.backToVisits", lang)}
        </Link>
      </section>
    );
  }

  if (!visit) {
    return (
      <section className="placeholder-page">
        <p>{t("state.loading", lang)}</p>
      </section>
    );
  }

  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <section className="referral-page">
      <div className="referral-header">
        <h1>
          {visit.id}, <span className="num">{visit.intake.age}</span>
        </h1>
      </div>

      <VisitStepStrip visitId={visit.id} current="referral" lang={lang} />

      <div className="referral-toolbar">
        <div className="referral-actions">
          <button
            type="button"
            className="btn-primary"
            onClick={() => window.print()}
          >
            {t("referral.print", lang)}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() =>
              navigate(`/visit/${encodeURIComponent(visit.id)}/result`)
            }
          >
            {t("referral.backToResult", lang)}
          </button>
        </div>

        <div className="referral-lang-tabs" role="group" aria-label={t("lang.switchLabel", lang)}>
          <button
            type="button"
            className={`lang-switch-btn${mobileBlockLang === "en" ? " is-active" : ""}`}
            onClick={() => setMobileBlockLang("en")}
          >
            {t("referral.showEnglish", lang)}
          </button>
          <button
            type="button"
            className={`lang-switch-btn${mobileBlockLang === "hi" ? " is-active" : ""}`}
            onClick={() => setMobileBlockLang("hi")}
          >
            {t("referral.showHindi", lang)}
          </button>
        </div>
      </div>

      <div className="referral-sheet">
        <div
          className={`referral-col${mobileBlockLang !== "en" ? " is-hidden-mobile" : ""}`}
        >
          <ReferralColumn visit={visit} blockLang="en" todayStr={todayStr} />
        </div>
        <div
          className={`referral-col${mobileBlockLang !== "hi" ? " is-hidden-mobile" : ""}`}
        >
          <ReferralColumn visit={visit} blockLang="hi" todayStr={todayStr} />
        </div>
      </div>
    </section>
  );
}
