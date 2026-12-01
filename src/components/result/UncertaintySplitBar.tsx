import { useId } from "react";
import { config } from "../../data/config";
import type { UncertaintySplit } from "../../data/types";
import { t, type Lang } from "../../i18n/t";
import "./UncertaintySplitBar.css";

interface UncertaintySplitBarProps {
  uncertainty: UncertaintySplit;
  lang: Lang;
  deferThreshold?: number;
}

export function UncertaintySplitBar({
  uncertainty,
  lang,
  deferThreshold = config.thresholds.deferThreshold,
}: UncertaintySplitBarProps) {
  const patternId = useId();
  const swatchPatternId = useId();
  const barWidth = 360;
  const barHeight = 14;
  const epiW = Math.max(0, Math.min(barWidth, uncertainty.epistemic * barWidth));
  const aleW = Math.max(
    0,
    Math.min(barWidth - epiW, uncertainty.aleatoric * barWidth)
  );
  const tickX = deferThreshold * barWidth;

  const gapMeaning =
    uncertainty.epistemic >= 0.3
      ? t("result.gapHigh", lang)
      : t("result.gapLow", lang);
  const ambMeaning =
    uncertainty.aleatoric >= 0.3
      ? t("result.ambiguityHigh", lang)
      : t("result.ambiguityLow", lang);

  return (
    <div className="uncertainty-bar-wrap">
      <svg
        className="uncertainty-svg"
        viewBox={`0 0 ${barWidth} 36`}
        role="img"
        aria-label={`${t("result.gapLine", lang, {
          val: uncertainty.epistemic.toFixed(2),
          meaning: gapMeaning,
        })} ${t("result.ambiguityLine", lang, {
          val: uncertainty.aleatoric.toFixed(2),
          meaning: ambMeaning,
        })}`}
      >
        <defs>
          <pattern
            id={patternId}
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill="var(--surface)" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="6"
              stroke="var(--aleatoric)"
              strokeWidth="3"
            />
          </pattern>
        </defs>

        <rect
          x="0"
          y="4"
          width={barWidth}
          height={barHeight}
          fill="var(--paper)"
          stroke="var(--rule-strong)"
          strokeWidth="1"
        />
        {epiW > 0 && (
          <rect
            x="0"
            y="4"
            width={epiW}
            height={barHeight}
            fill="var(--epistemic)"
          />
        )}
        {aleW > 0 && (
          <rect
            x={epiW}
            y="4"
            width={aleW}
            height={barHeight}
            fill={`url(#${patternId})`}
          />
        )}

        {/* Defer threshold vertical tick */}
        <line
          x1={tickX}
          y1="0"
          x2={tickX}
          y2="22"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
        <text
          x={Math.min(barWidth - 8, tickX)}
          y="33"
          textAnchor="end"
          className="uncertainty-tick-label"
        >
          {t("result.deferThreshold", lang)}
        </text>
      </svg>

      <ul className="uncertainty-legend">
        <li className="uncertainty-legend-row">
          <svg
            className="uncertainty-swatch"
            viewBox="0 0 16 12"
            aria-hidden="true"
          >
            <rect width="16" height="12" fill="var(--epistemic)" />
          </svg>
          <span className="num">
            {t("result.gapLine", lang, {
              val: uncertainty.epistemic.toFixed(2),
              meaning: gapMeaning,
            })}
          </span>
        </li>
        <li className="uncertainty-legend-row">
          <svg
            className="uncertainty-swatch"
            viewBox="0 0 16 12"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={swatchPatternId}
                width="5"
                height="5"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <rect width="5" height="5" fill="var(--surface)" />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="5"
                  stroke="var(--aleatoric)"
                  strokeWidth="2.5"
                />
              </pattern>
            </defs>
            <rect
              width="16"
              height="12"
              fill={`url(#${swatchPatternId})`}
              stroke="var(--rule-strong)"
              strokeWidth="0.5"
            />
          </svg>
          <span className="num">
            {t("result.ambiguityLine", lang, {
              val: uncertainty.aleatoric.toFixed(2),
              meaning: ambMeaning,
            })}
          </span>
        </li>
      </ul>
    </div>
  );
}
