import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { FeedbackPanel } from "../components/result/FeedbackPanel";
import { FindingsList } from "../components/result/FindingsList";
import { IntakeSummaryPanel } from "../components/result/IntakeSummaryPanel";
import { StageStrip } from "../components/result/StageStrip";
import { UncertaintySplitBar } from "../components/result/UncertaintySplitBar";
import { VisitStepStrip } from "../components/shell/VisitStepStrip";
import { ImageViewer } from "../components/viewer/ImageViewer";
import { staticSource } from "../data/adapter";
import { config } from "../data/config";
import { localStore } from "../data/db";
import { conformalCall, evaluateTriage, getActiveLinkedIds } from "../data/rules";
import type { Call, Finding, Modality, VisitDetail } from "../data/types";
import { t, type I18nKey } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./ResultPage.css";

type CoverageLevel = 0.8 | 0.9 | 0.95;

const QHAT_FALLBACK: Record<CoverageLevel, number> = {
  0.8: 0.68,
  0.9: 0.78,
  0.95: 0.88,
};

export function ResultPage() {
  const { id = "SR-0001" } = useParams();
  const lang = useSessionStore((s) => s.lang);
  const hoverFieldId = useSessionStore((s) => s.hoverFieldId);
  const hoverRegionId = useSessionStore((s) => s.hoverRegionId);
  const pinnedFieldIds = useSessionStore((s) => s.pinnedFieldIds);
  const setHoverField = useSessionStore((s) => s.setHoverField);
  const setHoverRegion = useSessionStore((s) => s.setHoverRegion);
  const togglePinField = useSessionStore((s) => s.togglePinField);
  const clearLinking = useSessionStore((s) => s.clearLinking);
  const navigate = useNavigate();

  const [visit, setVisit] = useState<VisitDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [coverage, setCoverage] = useState<CoverageLevel>(
    config.thresholds.defaultCoverage
  );
  const [modality, setModality] = useState<Modality>(
    config.features.fusion ? "fused" : "image"
  );
  const [activeTab, setActiveTab] = useState<"read" | "intake">("read");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const local = await localStore.getVisit(id).catch(() => undefined);
        const data = local ?? (await staticSource.getVisit(id));
        if (!cancelled) {
          setVisit(data);
          clearLinking();
        }
      } catch {
        if (!cancelled) setNotFound(true);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, clearLinking]);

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

  const fusionEnabled = config.features.fusion;
  const activeModality: Modality = fusionEnabled ? modality : "image";
  const read = visit.reads[activeModality];
  const limitedImage = visit.imageNote.toLowerCase().includes("limited image");

  const conformalSet =
    activeModality === "image"
      ? visit.conformal.find((c) => c.coverage === coverage)?.setsByLabel
      : undefined;

  const activeCalls = (conformalSet ??
    Object.fromEntries(
      config.findings.map((f) => [
        f,
        conformalCall(read.findings[f].p, QHAT_FALLBACK[coverage]),
      ])
    )) as Record<Finding, Call>;

  const triageResult = evaluateTriage({
    quality: visit.scan.quality,
    calls: activeCalls,
    uncertainty: read.uncertainty,
    limitedImage,
  });

  const { activeRegionIds, activeFieldIds } = fusionEnabled
    ? getActiveLinkedIds(visit.links, hoverFieldId, hoverRegionId, pinnedFieldIds)
    : { activeRegionIds: [], activeFieldIds: [] };

  return (
    <section className="result-page">
      <div className="result-topbar">
        <h1>
          {visit.id}, <span className="num">{visit.intake.age}</span>
        </h1>
        <VisitStepStrip visitId={visit.id} current="result" lang={lang} />
      </div>

      <div className="result-narrow-notice">
        <p>{t("responsive.tooNarrow", lang)}</p>
      </div>

      {fusionEnabled && (
        <div className="result-right-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "read"}
            className={`result-right-tab${activeTab === "read" ? " is-active" : ""}`}
            onClick={() => setActiveTab("read")}
          >
            {t("fusion.tab.read", lang)}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "intake"}
            className={`result-right-tab${activeTab === "intake" ? " is-active" : ""}`}
            onClick={() => setActiveTab("intake")}
          >
            {t("fusion.tab.intake", lang)}
          </button>
        </div>
      )}

      <div className={`result-workspace${fusionEnabled ? " has-fusion" : ""}`}>
        <div className="result-viewer-col">
          <ImageViewer
            frames={visit.scan.frames}
            quality={visit.scan.quality}
            regions={visit.regions}
            attention={visit.attention}
            imageNote={visit.imageNote}
            lang={lang}
            dimmed={fusionEnabled && activeModality === "form"}
            activeRegionIds={activeRegionIds}
            onRegionHover={setHoverRegion}
          />
        </div>

        {fusionEnabled && (
          <div className={activeTab !== "intake" ? "result-tab-hidden" : undefined}>
            <IntakeSummaryPanel
              visitId={visit.id}
              intake={visit.intake}
              links={visit.links}
              regions={visit.regions}
              currentTriage={triageResult.value}
              lang={lang}
              dimmed={activeModality === "image"}
              activeFieldIds={activeFieldIds}
              onFieldHover={setHoverField}
              onFieldPin={togglePinField}
              onClearHover={clearLinking}
            />
          </div>
        )}

        <aside
          className={`result-read-col${fusionEnabled && activeTab !== "read" ? " result-tab-hidden" : ""}`}
        >
          {fusionEnabled && (
            <div className="modality-bar">
              <span className="form-help">{t("fusion.modalityLabel", lang)}</span>
              <div
                className="modality-segmented"
                role="group"
                aria-label={t("fusion.modalityLabel", lang)}
              >
                {(["image", "form", "fused"] as const).map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    className={`modality-btn${activeModality === mod ? " is-active" : ""}`}
                    aria-pressed={activeModality === mod}
                    onClick={() => setModality(mod)}
                  >
                    {t(`fusion.modality.${mod}` as I18nKey, lang)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="result-section">
            <h2 className="result-section-heading">
              {t("result.triageHeading", lang)}
            </h2>
            <p className="result-triage-action">
              {t(`result.action.${triageResult.value}` as I18nKey, lang)}
            </p>
            <p className="result-triage-reason">
              {t(triageResult.reasonKey as I18nKey, lang)}
            </p>

            <details className="result-why-details">
              <summary>{t("result.whyAction", lang)}</summary>
              <div className="result-why-body">
                <p className="num">
                  {t("result.ruleFired", lang, { ruleId: triageResult.ruleId })}
                </p>
                {limitedImage && <p>{t("result.limitedImageNote", lang)}</p>}
              </div>
            </details>
          </div>

          <div className="result-section">
            <div className="result-uncertainty-header">
              <h2 className="result-section-heading">
                {t("result.uncertaintyHeading", lang)}
              </h2>
              <div className="coverage-control">
                <span>{t("result.coverageLabel", lang)}</span>
                <div
                  className="coverage-segmented"
                  role="group"
                  aria-label={t("result.coverageLabel", lang)}
                >
                  {([0.8, 0.9, 0.95] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`coverage-btn num${coverage === lvl ? " is-active" : ""}`}
                      aria-pressed={coverage === lvl}
                      onClick={() => setCoverage(lvl)}
                    >
                      {Math.round(lvl * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <UncertaintySplitBar uncertainty={read.uncertainty} lang={lang} />
          </div>

          <div className="result-section">
            <h2 className="result-section-heading">
              {t("result.findingsHeading", lang)}
            </h2>
            <FindingsList
              findings={read.findings}
              callsOverride={activeCalls}
              lang={lang}
            />
          </div>

          {config.features.stage && read.stageProbs && (
            <div className="result-section">
              <StageStrip
                stageProbs={read.stageProbs}
                coverage={coverage}
                lang={lang}
              />
            </div>
          )}

          <div className="result-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                navigate(`/visit/${encodeURIComponent(visit.id)}/referral`)
              }
            >
              {t("result.referralSummary", lang)}
            </button>
          </div>

          <div className="result-section">
            <FeedbackPanel visitId={visit.id} lang={lang} />
          </div>
        </aside>
      </div>
    </section>
  );
}
