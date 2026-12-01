import { Link } from "react-router-dom";
import { t, type Lang } from "../../i18n/t";
import "./VisitStepStrip.css";

export type VisitStep = "intake" | "scan" | "result" | "referral";

const STEPS: { key: VisitStep; labelKey: "steps.intake" | "steps.scan" | "steps.result" | "steps.referral" }[] = [
  { key: "intake", labelKey: "steps.intake" },
  { key: "scan", labelKey: "steps.scan" },
  { key: "result", labelKey: "steps.result" },
  { key: "referral", labelKey: "steps.referral" },
];

interface VisitStepStripProps {
  visitId: string;
  current: VisitStep;
  lang: Lang;
  canNavigate?: boolean;
}

export function VisitStepStrip({
  visitId,
  current,
  lang,
  canNavigate = true,
}: VisitStepStripProps) {
  const currentIdx = STEPS.findIndex((s) => s.key === current);

  return (
    <nav className="visit-steps" aria-label="Visit steps">
      <ol className="visit-steps-list">
        {STEPS.map((step, idx) => {
          const isCurrent = step.key === current;
          const isDone = idx < currentIdx;
          const label = `${idx + 1} ${t(step.labelKey, lang)}`;
          const path = `/visit/${encodeURIComponent(visitId)}/${step.key}`;

          return (
            <li
              key={step.key}
              className={`visit-step${isCurrent ? " is-current" : ""}${isDone ? " is-done" : ""}`}
            >
              {canNavigate && !isCurrent ? (
                <Link to={path} className="visit-step-link">
                  {label}
                  {isDone && (
                    <span className="visit-step-done">
                      {" "}
                      ({t("steps.done", lang)})
                    </span>
                  )}
                </Link>
              ) : (
                <span aria-current={isCurrent ? "step" : undefined}>
                  {label}
                  {isDone && (
                    <span className="visit-step-done">
                      {" "}
                      ({t("steps.done", lang)})
                    </span>
                  )}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
