import type { EvalFixtures } from "../../data/types";
import { t, type Lang } from "../../i18n/t";

const W = 480;
const H = 260;
const PAD = { top: 18, right: 24, bottom: 42, left: 54 };
const PW = W - PAD.left - PAD.right;
const PH = H - PAD.top - PAD.bottom;

function sx(val: number, min = 0, max = 1): number {
  return PAD.left + ((val - min) / (max - min)) * PW;
}

function sy(val: number, min = 0, max = 1): number {
  return PAD.top + (1 - (val - min) / (max - min)) * PH;
}

function Axes({
  xLabel,
  yLabel,
  xTicks = [0, 0.25, 0.5, 0.75, 1],
  yTicks = [0, 0.25, 0.5, 0.75, 1],
  xMin = 0,
  xMax = 1,
  yMin = 0,
  yMax = 1,
}: {
  xLabel: string;
  yLabel: string;
  xTicks?: number[];
  yTicks?: number[];
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}) {
  return (
    <g>
      <line
        x1={PAD.left}
        y1={PAD.top + PH}
        x2={PAD.left + PW}
        y2={PAD.top + PH}
        stroke="var(--rule-strong)"
        strokeWidth="1"
      />
      <line
        x1={PAD.left}
        y1={PAD.top}
        x2={PAD.left}
        y2={PAD.top + PH}
        stroke="var(--rule-strong)"
        strokeWidth="1"
      />
      {xTicks.map((tick) => {
        const x = sx(tick, xMin, xMax);
        return (
          <g key={tick}>
            <line
              x1={x}
              y1={PAD.top + PH}
              x2={x}
              y2={PAD.top + PH + 4}
              stroke="var(--rule-strong)"
            />
            <text
              x={x}
              y={PAD.top + PH + 18}
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-muted)"
            >
              {tick}
            </text>
          </g>
        );
      })}
      {yTicks.map((tick) => {
        const y = sy(tick, yMin, yMax);
        return (
          <g key={tick}>
            <line
              x1={PAD.left - 4}
              y1={y}
              x2={PAD.left}
              y2={y}
              stroke="var(--rule-strong)"
            />
            <text
              x={PAD.left - 8}
              y={y + 4}
              textAnchor="end"
              fontSize="12"
              fill="var(--ink-muted)"
            >
              {tick}
            </text>
          </g>
        );
      })}
      <text
        x={PAD.left + PW / 2}
        y={H - 6}
        textAnchor="middle"
        fontSize="13"
        fill="var(--ink)"
      >
        {xLabel}
      </text>
      <text
        x={16}
        y={PAD.top + PH / 2}
        textAnchor="middle"
        fontSize="13"
        fill="var(--ink)"
        transform={`rotate(-90 16 ${PAD.top + PH / 2})`}
      >
        {yLabel}
      </text>
    </g>
  );
}

export function ReliabilityChart({
  data,
  lang,
}: {
  data: EvalFixtures["reliability"];
  lang: Lang;
}) {
  const nonEmpty = data.bins.filter((b) => b.n > 0);
  const pts = nonEmpty.map((b) => `${sx(b.conf)},${sy(b.acc)}`).join(" ");
  const gapPoly =
    nonEmpty.length > 1
      ? [
          ...nonEmpty.map((b) => `${sx(b.conf)},${sy(b.acc)}`),
          ...[...nonEmpty].reverse().map((b) => `${sx(b.conf)},${sy(b.conf)}`),
        ].join(" ")
      : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="eval-chart-svg" role="img" aria-label={t("eval.reliability.title", lang, { ece: data.ece.toFixed(3) })}>
      <Axes
        xLabel={t("eval.reliability.xAxis", lang)}
        yLabel={t("eval.reliability.yAxis", lang)}
      />
      {gapPoly && (
        <polygon points={gapPoly} fill="var(--rule)" opacity="0.45" />
      )}
      <line
        x1={sx(0)}
        y1={sy(0)}
        x2={sx(1)}
        y2={sy(1)}
        stroke="var(--rule-strong)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      {nonEmpty.length > 1 && (
        <polyline
          points={pts}
          fill="none"
          stroke="var(--ink)"
          strokeWidth="2"
        />
      )}
      {nonEmpty.map((b, i) => (
        <circle
          key={i}
          cx={sx(b.conf)}
          cy={sy(b.acc)}
          r="3.5"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export function CoverageChart({
  data,
  lang,
}: {
  data: EvalFixtures["coverage"];
  lang: Lang;
}) {
  const pts = data
    .map((d) => `${sx(d.target, 0.5, 1)},${sy(d.empirical, 0.5, 1)}`)
    .join(" ");
  const last = data[data.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="eval-chart-svg" role="img" aria-label={t("eval.coverage.title", lang)}>
      <Axes
        xLabel={t("eval.coverage.xAxis", lang)}
        yLabel={t("eval.coverage.yAxis", lang)}
        xMin={0.5}
        xMax={1}
        yMin={0.5}
        yMax={1}
        xTicks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]}
        yTicks={[0.5, 0.6, 0.7, 0.8, 0.9, 1]}
      />
      <line
        x1={sx(0.5, 0.5, 1)}
        y1={sy(0.5, 0.5, 1)}
        x2={sx(1, 0.5, 1)}
        y2={sy(1, 0.5, 1)}
        stroke="var(--rule-strong)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />
      <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="2" />
      <text
        x={sx(0.92, 0.5, 1)}
        y={sy(0.95, 0.5, 1)}
        fontSize="12"
        fill="var(--ink-muted)"
      >
        {t("eval.coverage.targetLabel", lang)}
      </text>
      {last && (
        <text
          x={sx(last.target, 0.5, 1) - 4}
          y={sy(last.empirical, 0.5, 1) + 14}
          textAnchor="end"
          fontSize="12"
          fill="var(--ink)"
          fontWeight="600"
        >
          {t("eval.coverage.empiricalLabel", lang)}
        </text>
      )}
    </svg>
  );
}

export function RiskCoverageChart({
  data,
  lang,
}: {
  data: EvalFixtures["riskCoverage"];
  lang: Lang;
}) {
  const maxErr = Math.max(0.4, ...data.map((d) => d.error));
  const yMax = Math.ceil(maxErr * 10) / 10;
  const pts = data
    .map((d) => `${sx(d.deferred, 0, 0.8)},${sy(d.error, 0, yMax)}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="eval-chart-svg" role="img" aria-label={t("eval.risk.title", lang)}>
      <Axes
        xLabel={t("eval.risk.xAxis", lang)}
        yLabel={t("eval.risk.yAxis", lang)}
        xMin={0}
        xMax={0.8}
        yMin={0}
        yMax={yMax}
        xTicks={[0, 0.2, 0.4, 0.6, 0.8]}
        yTicks={[0, +(yMax / 2).toFixed(2), yMax]}
      />
      <polyline points={pts} fill="none" stroke="var(--ink)" strokeWidth="2" />
      {data.map((d, i) => (
        <circle
          key={i}
          cx={sx(d.deferred, 0, 0.8)}
          cy={sy(d.error, 0, yMax)}
          r="3.5"
          fill="var(--surface)"
          stroke="var(--ink)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export function UncertaintyVsErrorChart({
  data,
  lang,
}: {
  data: EvalFixtures["uncertaintyVsError"];
  lang: Lang;
}) {
  const maxErr = Math.max(0.5, ...data.map((d) => d.errorRate));
  const yMax = Math.ceil(maxErr * 10) / 10;
  const barW = PW / Math.max(1, data.length) * 0.5;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="eval-chart-svg" role="img" aria-label={t("eval.uncError.title", lang)}>
      <Axes
        xLabel={t("eval.uncError.xAxis", lang)}
        yLabel={t("eval.uncError.yAxis", lang)}
        xMin={0.5}
        xMax={4.5}
        yMin={0}
        yMax={yMax}
        xTicks={[1, 2, 3, 4]}
        yTicks={[0, +(yMax / 2).toFixed(2), yMax]}
      />
      {data.map((d) => {
        const cx = sx(d.bin, 0.5, 4.5);
        const topY = sy(d.errorRate, 0, yMax);
        const baseY = sy(0, 0, yMax);
        return (
          <g key={d.bin}>
            <rect
              x={cx - barW / 2}
              y={topY}
              width={barW}
              height={Math.max(1, baseY - topY)}
              fill="var(--ink)"
              opacity="0.85"
            />
            <text
              x={cx}
              y={topY - 6}
              textAnchor="middle"
              fontSize="12"
              fill="var(--ink-muted)"
            >
              {d.errorRate.toFixed(2)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
