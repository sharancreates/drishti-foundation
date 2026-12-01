import { config } from "../../data/config";
import type { Call, Finding, FindingRead } from "../../data/types";
import { t, type I18nKey, type Lang } from "../../i18n/t";
import "./FindingsList.css";

interface FindingsListProps {
  findings: Record<Finding, FindingRead>;
  callsOverride?: Record<Finding, Call>;
  lang: Lang;
}

export function FindingsList({
  findings,
  callsOverride,
  lang,
}: FindingsListProps) {
  return (
    <table className="findings-table">
      <tbody>
        {config.findings.map((fKey) => {
          const item = findings[fKey];
          const call = callsOverride?.[fKey] ?? item.call;
          const isUnclear = call === "unclear";
          return (
            <tr key={fKey} className={isUnclear ? "is-unclear" : undefined}>
              <td className="findings-name">
                {t(`finding.${fKey}` as I18nKey, lang)}
              </td>
              <td className="findings-prob num">
                {t("result.intervalFormat", lang, {
                  p: item.p.toFixed(2),
                  lo: item.lo.toFixed(2),
                  hi: item.hi.toFixed(2),
                })}
              </td>
              <td className="findings-call">
                {t(`call.${call}` as I18nKey, lang)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
