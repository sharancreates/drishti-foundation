import { useEffect, useState } from "react";
import {
  CoverageChart,
  ReliabilityChart,
  RiskCoverageChart,
  UncertaintyVsErrorChart,
} from "../components/eval/EvalCharts";
import { staticSource } from "../data/adapter";
import { config } from "../data/config";
import type { EvalFixtures } from "../data/types";
import { t, type I18nKey } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./EvaluationPage.css";

export function EvaluationPage() {
  const lang = useSessionStore((s) => s.lang);
  const [data, setData] = useState<EvalFixtures | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    staticSource
      .getEval()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setError(t("state.loadError", lang));
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  return (
    <section className="eval-page">
      <header className="eval-header">
        <h1>{t("route.evaluation.heading", lang)}</h1>
        <p className="eval-disclaimer">{t("eval.headerNote", lang)}</p>
      </header>

      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>{t("state.loading", lang)}</p>}

      {data && (
        <div className="eval-grid">
          <article className="eval-chart-block">
            <h2 className="num">
              {t("eval.reliability.title", lang, {
                ece: data.reliability.ece.toFixed(3),
              })}
            </h2>
            <ReliabilityChart data={data.reliability} lang={lang} />
            <p className="eval-how-to-read">
              {t("eval.reliability.how", lang)}
            </p>
          </article>

          <article className="eval-chart-block">
            <h2>{t("eval.coverage.title", lang)}</h2>
            <CoverageChart data={data.coverage} lang={lang} />
            <p className="eval-how-to-read">{t("eval.coverage.how", lang)}</p>
          </article>

          <article className="eval-chart-block">
            <h2>{t("eval.risk.title", lang)}</h2>
            <RiskCoverageChart data={data.riskCoverage} lang={lang} />
            <p className="eval-how-to-read">{t("eval.risk.how", lang)}</p>
          </article>

          <article className="eval-chart-block">
            <h2>{t("eval.uncError.title", lang)}</h2>
            <UncertaintyVsErrorChart
              data={data.uncertaintyVsError}
              lang={lang}
            />
            <p className="eval-how-to-read">{t("eval.uncError.how", lang)}</p>
          </article>
        </div>
      )}

      {data && config.features.fusion && data.ablation && (
        <section className="eval-ablation">
          <h2>{t("eval.ablation.heading", lang)}</h2>
          <div className="eval-ablation-wrap">
            <table className="eval-ablation-table">
              <thead>
                <tr>
                  <th scope="col">{t("eval.ablation.model", lang)}</th>
                  <th scope="col">{t("eval.ablation.f1", lang)}</th>
                  {config.findings.map((f) => (
                    <th key={f} scope="col">
                      {t(`finding.${f}` as I18nKey, lang)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.ablation.map((row) => (
                  <tr key={row.model}>
                    <td>{t(`eval.ablation.${row.model}` as I18nKey, lang)}</td>
                    <td className="num">
                      {row.f1.mean.toFixed(2)} ({row.f1.lo.toFixed(2)}–{row.f1.hi.toFixed(2)})
                    </td>
                    {config.findings.map((f) => {
                      const auc = row.auc[f];
                      return (
                        <td key={f} className="num">
                          {auc.mean.toFixed(2)} ({auc.lo.toFixed(2)}–{auc.hi.toFixed(2)})
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {data && config.features.stage && data.stageQwk && (
        <section className="eval-ablation">
          <h2>{t("eval.stageQwk.heading", lang)}</h2>
          <p className="num">
            {t("eval.stageQwk.value", lang, {
              mean: data.stageQwk.mean.toFixed(2),
              lo: data.stageQwk.lo.toFixed(2),
              hi: data.stageQwk.hi.toFixed(2),
            })}
          </p>
        </section>
      )}
    </section>
  );
}
