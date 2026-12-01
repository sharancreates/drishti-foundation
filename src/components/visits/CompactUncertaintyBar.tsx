import { useId } from "react";
import type { UncertaintySplit } from "../../data/types";
import { t, type Lang } from "../../i18n/t";

interface CompactUncertaintyBarProps {
  uncertainty: UncertaintySplit;
  lang: Lang;
}

export function CompactUncertaintyBar({
  uncertainty,
  lang,
}: CompactUncertaintyBarProps) {
  const patternId = useId();
  const width = 96;
  const height = 10;
  const epiWidth = Math.max(0, Math.min(width, uncertainty.epistemic * width));
  const aleWidth = Math.max(
    0,
    Math.min(width - epiWidth, uncertainty.aleatoric * width)
  );

  const tooltip = t("visits.uncertaintyTooltip", lang, {
    epistemic: uncertainty.epistemic.toFixed(2),
    aleatoric: uncertainty.aleatoric.toFixed(2),
    total: uncertainty.total.toFixed(2),
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={tooltip}
    >
      <title>{tooltip}</title>
      <defs>
        <pattern
          id={patternId}
          width="4"
          height="4"
          patternTransform="rotate(45 0 0)"
          patternUnits="userSpaceOnUse"
        >
          <rect width="4" height="4" fill="var(--surface)" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="4"
            stroke="var(--aleatoric)"
            strokeWidth="2.5"
          />
        </pattern>
      </defs>
      <rect
        x="0"
        y="0"
        width={width}
        height={height}
        fill="var(--paper)"
        stroke="var(--rule-strong)"
        strokeWidth="1"
      />
      {epiWidth > 0 && (
        <rect
          x="0"
          y="0"
          width={epiWidth}
          height={height}
          fill="var(--epistemic)"
        />
      )}
      {aleWidth > 0 && (
        <rect
          x={epiWidth}
          y="0"
          width={aleWidth}
          height={height}
          fill={`url(#${patternId})`}
        />
      )}
    </svg>
  );
}
