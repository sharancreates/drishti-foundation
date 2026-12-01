import { t, type Lang } from "../../i18n/t";
import "./StageStrip.css";

const NUMERALS = ["I", "II", "III", "IV"] as const;

interface StageStripProps {
  stageProbs: [number, number, number, number];
  coverage: 0.8 | 0.9 | 0.95;
  lang: Lang;
}

function computeOrdinalSet(
  probs: [number, number, number, number],
  coverage: number
): { start: number; end: number } {
  // Find contiguous interval containing the mode whose cumulative prob >= coverage
  let mode = 0;
  for (let i = 1; i < 4; i++) {
    if (probs[i]! > probs[mode]!) mode = i;
  }

  let start = mode;
  let end = mode;
  let sum = probs[mode]!;

  while (sum < coverage && (start > 0 || end < 3)) {
    const leftProb = start > 0 ? probs[start - 1]! : -1;
    const rightProb = end < 3 ? probs[end + 1]! : -1;
    if (leftProb >= rightProb && start > 0) {
      start -= 1;
      sum += leftProb;
    } else if (end < 3) {
      end += 1;
      sum += rightProb;
    } else {
      break;
    }
  }

  return { start, end };
}

export function StageStrip({ stageProbs, coverage, lang }: StageStripProps) {
  const { start, end } = computeOrdinalSet(stageProbs, coverage);
  const span = end - start + 1;
  const covPct = Math.round(coverage * 100);
  const maxProb = Math.max(0.4, ...stageProbs);

  const leftPct = start * 25;
  const widthPct = span * 25;

  const sentence =
    start === end
      ? t("stage.singleSentence", lang, {
          coverage: covPct,
          from: NUMERALS[start]!,
        })
      : t("stage.rangeSentence", lang, {
          coverage: covPct,
          from: NUMERALS[start]!,
          to: NUMERALS[end]!,
        });

  return (
    <div className="stage-strip">
      <h2 className="result-section-heading">{t("stage.heading", lang)}</h2>

      <div className="stage-cols" role="img" aria-label={sentence}>
        {stageProbs.map((p, idx) => (
          <div key={NUMERALS[idx]} className="stage-col">
            <span className="stage-prob num">{p.toFixed(2)}</span>
            <div
              className="stage-bar"
              style={{ height: `${Math.round((p / maxProb) * 44)}px` }}
            />
            <span className="stage-numeral">{NUMERALS[idx]}</span>
          </div>
        ))}
      </div>

      <div className="stage-bracket-track" aria-hidden="true">
        <div
          className="stage-bracket"
          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
        />
      </div>

      <p className="stage-sentence">
        {sentence}
        {span >= 3 ? ` ${t("stage.wideWarning", lang)}` : ""}
      </p>
    </div>
  );
}
