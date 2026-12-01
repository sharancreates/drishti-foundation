import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { VisitStepStrip } from "../components/shell/VisitStepStrip";
import { staticSource } from "../data/adapter";
import { config } from "../data/config";
import { localStore } from "../data/db";
import { conformalCall, evaluateTriage } from "../data/rules";
import type { Finding, QualityIssue, VisitDetail } from "../data/types";
import { t, type I18nKey } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./ScanPage.css";

function getIssueBox(issue: QualityIssue | undefined): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  switch (issue) {
    case "shadowing":
      return { x: 275, y: 185, w: 95, h: 175 };
    case "poor_coupling":
      return { x: 185, y: 38, w: 270, h: 95 };
    case "motion_blur":
      return { x: 205, y: 165, w: 145, h: 105 };
    case "low_contrast":
      return { x: 160, y: 120, w: 320, h: 210 };
    case "structure_not_visible":
    default:
      return { x: 195, y: 160, w: 150, h: 110 };
  }
}

export function ScanPage() {
  const { id = "SR-0001" } = useParams();
  const lang = useSessionStore((s) => s.lang);
  const navigate = useNavigate();

  const [visit, setVisit] = useState<VisitDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [frameIdx, setFrameIdx] = useState(0);
  const [limitedImage, setLimitedImage] = useState(false);
  const [swapping, setSwapping] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const local = await localStore.getVisit(id).catch(() => undefined);
        const data = local ?? (await staticSource.getVisit(id));
        if (!cancelled) {
          setVisit(data);
          const firstBad = data.scan.quality.findIndex((q) => !q.adequate);
          setFrameIdx(firstBad >= 0 ? firstBad : 0);
          setLimitedImage(data.imageNote.toLowerCase().includes("limited image"));
        }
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

  const frames = visit.scan.frames;
  const quality = visit.scan.quality;
  const currentFrame = frames[frameIdx] ?? frames[0]!;
  const currentQuality = quality[frameIdx] ?? quality[0]!;
  const currentIssue = currentQuality.issues[0];

  const metViews = new Set(
    quality.filter((q) => q.adequate && q.view).map((q) => q.view as string)
  );
  const allViewsMet = config.requiredViews.every((v) => metViews.has(v.id));
  const allAdequate = quality.every((q) => q.adequate);
  const canContinue = (allViewsMet && allAdequate) || limitedImage;

  const updateVisitAndTriage = async (
    nextVisit: VisitDetail,
    isLimited: boolean
  ) => {
    const read = nextVisit.reads.image;
    const calls = Object.fromEntries(
      config.findings.map((f) => [f, read.findings[f].call])
    ) as Record<Finding, "present" | "absent" | "unclear">;

    const nextTriage = evaluateTriage({
      quality: nextVisit.scan.quality,
      calls,
      uncertainty: read.uncertainty,
      limitedImage: isLimited,
    });

    const updated: VisitDetail = {
      ...nextVisit,
      triage: nextTriage,
      conformal: [0.8, 0.9, 0.95].map((cov) => ({
        coverage: cov as 0.8 | 0.9 | 0.95,
        setsByLabel: Object.fromEntries(
          config.findings.map((f) => [
            f,
            conformalCall(read.findings[f].p, cov === 0.8 ? 0.68 : cov === 0.9 ? 0.78 : 0.88),
          ])
        ) as Record<Finding, "present" | "absent" | "unclear">,
      })),
    };

    setVisit(updated);
    try {
      await localStore.saveVisit(updated);
    } catch {
      // Ignore storage error in read-only contexts
    }
  };

  const handleRescan = async () => {
    const targetIdx = !currentQuality.adequate
      ? frameIdx
      : quality.findIndex((q) => !q.adequate);
    if (targetIdx < 0) return;

    const alt = visit.scan.rescanAlternatives?.[targetIdx];
    if (!alt) return;

    setFrameIdx(targetIdx);
    setSwapping(true);

    window.setTimeout(async () => {
      const nextFrames = visit.scan.frames.map((f, i) =>
        i === targetIdx ? { ...f, src: alt.src } : f
      );
      const nextQuality = visit.scan.quality.map((q, i) =>
        i === targetIdx ? alt.quality : q
      );
      const nextVisit: VisitDetail = {
        ...visit,
        scan: {
          ...visit.scan,
          frames: nextFrames,
          quality: nextQuality,
        },
        imageNote: "All required pelvic views are clearly visible.",
      };
      setSwapping(false);
      await updateVisitAndTriage(nextVisit, limitedImage);
    }, 200);
  };

  const handleAcceptAnyway = async () => {
    setLimitedImage(true);
    const nextVisit: VisitDetail = {
      ...visit,
      imageNote: `Limited image. ${visit.imageNote}`,
    };
    await updateVisitAndTriage(nextVisit, true);
  };

  const causeKey: I18nKey = currentIssue
    ? (`quality.cause.${currentIssue}` as I18nKey)
    : "quality.cause.adequate";
  const box = getIssueBox(currentIssue);

  return (
    <section className="scan-page">
      <div className="scan-topbar">
        <h1>
          {visit.id}, <span className="num">{visit.intake.age}</span>
        </h1>
        <VisitStepStrip visitId={visit.id} current="scan" lang={lang} />
      </div>

      <div className="scan-narrow-notice">
        <p>{t("responsive.tooNarrow", lang)}</p>
      </div>

      <div className="scan-workspace">
        <div className="scan-viewer-col" data-surface="viewer">
          <div className="scan-stage-wrap">
            <img
              src={currentFrame.src}
              alt={`${t("scan.frameOf", lang, { current: frameIdx + 1, total: frames.length })}: ${t(causeKey, lang)}`}
              className={`scan-stage-img${swapping ? " is-swapping" : ""}`}
            />
            <svg
              className="scan-quality-overlay"
              viewBox="0 0 640 480"
              aria-hidden="true"
            >
              {/* Depth ruler ticks along left edge */}
              {[90, 170, 250, 330, 410].map((y, idx) => (
                <g key={y} opacity="0.6">
                  <line
                    x1="12"
                    y1={y}
                    x2="24"
                    y2={y}
                    stroke="var(--ink-on-viewer)"
                    strokeWidth="1.5"
                  />
                  <text
                    x="28"
                    y={y + 4}
                    fill="var(--ink-on-viewer)"
                    fontSize="12"
                  >
                    {idx * 2} cm
                  </text>
                </g>
              ))}
              {!currentQuality.adequate && (
                <rect
                  x={box.x}
                  y={box.y}
                  width={box.w}
                  height={box.h}
                  fill="none"
                  stroke="var(--amber)"
                  strokeWidth="2"
                />
              )}
            </svg>
          </div>

          <div className="scan-frame-meta">
            <div className="scan-frame-count num">
              {t("scan.frameOf", lang, {
                current: frameIdx + 1,
                total: frames.length,
              })}
            </div>

            <div className="scan-strip" role="list">
              {frames.map((f, idx) => {
                const q = quality[idx];
                const issue = q?.issues[0];
                const label = q?.adequate
                  ? t("quality.adequate", lang)
                  : t(`quality.issue.${issue ?? "low_contrast"}` as I18nKey, lang);
                return (
                  <button
                    key={f.src + idx}
                    type="button"
                    className={`scan-thumb${idx === frameIdx ? " is-selected" : ""}`}
                    aria-pressed={idx === frameIdx}
                    onClick={() => setFrameIdx(idx)}
                  >
                    <img src={f.src} alt="" />
                    <span className="scan-thumb-label">{label}</span>
                  </button>
                );
              })}
            </div>

            <p className="scan-cause-line">{t(causeKey, lang)}</p>
          </div>
        </div>

        <aside className="scan-panel-col">
          <div className="scan-section">
            <h2>{t("scan.requiredViews", lang)}</h2>
            <ul className="required-views-list">
              {config.requiredViews.map((rv) => {
                const done = metViews.has(rv.id);
                return (
                  <li key={rv.id} className="required-view-row">
                    <span>{t(rv.labelKey as I18nKey, lang)}</span>
                    <span
                      className={`required-view-status${done ? " is-done" : ""}`}
                    >
                      {done ? t("scan.viewDone", lang) : t("scan.viewNeeds", lang)}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="scan-section">
            <h2>{t("scan.thisFrame", lang)}</h2>
            <p>{t(causeKey, lang)}</p>
          </div>

          <div className="scan-actions">
            {!canContinue ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => void handleRescan()}
              >
                {t("scan.rescanView", lang)}
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  navigate(`/visit/${encodeURIComponent(visit.id)}/result`)
                }
              >
                {t("scan.continueToResult", lang)}
              </button>
            )}

            {(!allAdequate || !allViewsMet) && !limitedImage && (
              <button
                type="button"
                className="btn-text"
                onClick={() => void handleAcceptAnyway()}
              >
                {t("scan.acceptAnyway", lang)}
              </button>
            )}

            {limitedImage && (
              <p className="scan-consequence">{t("scan.limitedConsequence", lang)}</p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
