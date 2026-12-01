import { useState, type KeyboardEvent } from "react";
import { simulatedPredictor } from "../../data/predictor";
import type {
  FormLink,
  IntakeForm,
  Region,
  SymptomKey,
  Triage,
} from "../../data/types";
import { t, type I18nKey, type Lang } from "../../i18n/t";
import "./IntakeSummaryPanel.css";

const SYMPTOM_KEYS: SymptomKey[] = [
  "dysmenorrhea",
  "deep_dyspareunia",
  "chronic_pelvic_pain",
  "painful_bowel_movements",
  "urinary_symptoms_cyclical",
  "trouble_conceiving",
];

interface IntakeSummaryPanelProps {
  visitId: string;
  intake: IntakeForm;
  links: FormLink[];
  regions: Region[];
  currentTriage: Triage;
  lang: Lang;
  dimmed?: boolean;
  activeFieldIds: string[];
  onFieldHover: (fieldId: string | null) => void;
  onFieldPin: (fieldId: string) => void;
  onClearHover: () => void;
}

export function IntakeSummaryPanel({
  visitId,
  intake,
  links,
  regions,
  currentTriage,
  lang,
  dimmed = false,
  activeFieldIds,
  onFieldHover,
  onFieldPin,
  onClearHover,
}: IntakeSummaryPanelProps) {
  const [maskedResult, setMaskedResult] = useState<{
    triage: Triage;
    changed: boolean;
  } | null>(null);

  const linkForField = (field: SymptomKey | "notes"): FormLink | undefined =>
    links.find((l) => l.field === field);

  const regionLabelFor = (link: FormLink | undefined): string => {
    const rId = link?.links[0]?.regionId;
    const reg = regions.find((r) => r.id === rId);
    return reg?.label ?? "";
  };

  const handleKeyDown = (e: KeyboardEvent, fieldId: string) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onFieldPin(fieldId);
    } else if (e.key === "Escape") {
      onClearHover();
    }
  };

  const leakageLink = links.find((l) => l.leakageFlag);

  const runLeakageCheck = async () => {
    if (!leakageLink) return;
    await simulatedPredictor.predictMasked({
      visitId,
      fieldIds: [leakageLink.id],
    });
    const afterTriage = leakageLink.maskedEffect?.triage ?? currentTriage;
    setMaskedResult({
      triage: afterTriage,
      changed: afterTriage !== currentTriage,
    });
  };

  return (
    <div
      className={`intake-summary-panel${dimmed ? " is-dimmed" : ""}`}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClearHover();
      }}
    >
      <h2>{t("fusion.intakeSummary", lang)}</h2>

      <dl className="intake-summary-dl">
        <dt>{t("intake.age", lang)}</dt>
        <dd className="num">{intake.age}</dd>
        <dt>{t("intake.cycle", lang)}</dt>
        <dd>{t(`intake.cycle.${intake.cycle}` as I18nKey, lang)}</dd>
        <dt>{t("referral.painScore", lang)}</dt>
        <dd className="num">{intake.painScore} / 10</dd>

        {SYMPTOM_KEYS.map((sk) => {
          const link = linkForField(sk);
          const isLinked = Boolean(link);
          const isActive =
            isLinked &&
            (activeFieldIds.includes(link!.id) || activeFieldIds.includes(sk));
          const regLabel = regionLabelFor(link);

          return (
            <div key={sk} style={{ display: "contents" }}>
              <dt>{t(`symptom.${sk}` as I18nKey, lang)}</dt>
              <dd>
                {isLinked ? (
                  <span
                    tabIndex={0}
                    role="button"
                    aria-pressed={isActive}
                    aria-label={`${t(`symptom.${sk}` as I18nKey, lang)}: ${t(`intake.severity.${intake.symptoms[sk]}` as I18nKey, lang)}${regLabel ? `, ${regLabel}` : ""}`}
                    className={`intake-linked-item${isActive ? " is-active" : ""}`}
                    onMouseEnter={() => onFieldHover(link!.id)}
                    onMouseLeave={() => onFieldHover(null)}
                    onFocus={() => onFieldHover(link!.id)}
                    onBlur={() => onFieldHover(null)}
                    onClick={() => onFieldPin(link!.id)}
                    onKeyDown={(e) => handleKeyDown(e, link!.id)}
                  >
                    {t(`intake.severity.${intake.symptoms[sk]}` as I18nKey, lang)}
                  </span>
                ) : (
                  t(`intake.severity.${intake.symptoms[sk]}` as I18nKey, lang)
                )}
              </dd>
            </div>
          );
        })}
      </dl>

      {intake.notes && (
        <div className="intake-notes-block">
          <p className="intake-notes-text">
            {leakageLink ? (
              <span
                tabIndex={0}
                role="button"
                aria-pressed={activeFieldIds.includes(leakageLink.id)}
                className="intake-leak-span"
                onMouseEnter={() => onFieldHover(leakageLink.id)}
                onMouseLeave={() => onFieldHover(null)}
                onFocus={() => onFieldHover(leakageLink.id)}
                onBlur={() => onFieldHover(null)}
                onClick={() => onFieldPin(leakageLink.id)}
                onKeyDown={(e) => handleKeyDown(e, leakageLink.id)}
              >
                {intake.notes}
                {activeFieldIds.includes(leakageLink.id) && (
                  <span className="intake-leak-marker">
                    ({t("fusion.possibleLeak", lang)})
                  </span>
                )}
              </span>
            ) : (
              intake.notes
            )}
          </p>
        </div>
      )}

      {intake.priorSurgeryFindings && (
        <div className="intake-notes-block">
          <div className="form-label">{t("intake.priorSurgery", lang)}</div>
          <p className="intake-notes-text">
            <span className="intake-leak-span">{intake.priorSurgeryFindings}</span>
            <span className="intake-leak-marker">
              ({t("fusion.possibleLeak", lang)})
            </span>
          </p>
        </div>
      )}

      {leakageLink && (
        <div
          className={`leakage-box${maskedResult?.changed ? " is-changed" : ""}`}
        >
          <div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => void runLeakageCheck()}
            >
              {t("fusion.maskAndReread", lang)}
            </button>
          </div>

          {maskedResult && (
            <>
              <div className="leakage-compare">
                <div>
                  <strong>{t("fusion.beforeMask", lang)}</strong>
                  <div>{t(`triage.${currentTriage}` as I18nKey, lang)}</div>
                </div>
                <div>
                  <strong>{t("fusion.afterMask", lang)}</strong>
                  <div>{t(`triage.${maskedResult.triage}` as I18nKey, lang)}</div>
                </div>
              </div>
              <p
                className={
                  maskedResult.changed
                    ? "leakage-changed-msg"
                    : "leakage-unchanged-msg"
                }
              >
                {maskedResult.changed
                  ? t("fusion.leakageChanged", lang, {
                      before: t(`triage.${currentTriage}` as I18nKey, lang),
                      after: t(`triage.${maskedResult.triage}` as I18nKey, lang),
                    })
                  : t("fusion.leakageUnchanged", lang, {
                      before: t(`triage.${currentTriage}` as I18nKey, lang),
                    })}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
