import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CompactUncertaintyBar } from "../components/visits/CompactUncertaintyBar";
import { staticSource } from "../data/adapter";
import { localStore } from "../data/db";
import { sortVisits } from "../data/rules";
import type { Triage, VisitSummary } from "../data/types";
import { t } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./VisitsPage.css";

type StatusFilter = "all" | Triage;
type UncertaintyFilter = "all" | "epistemic" | "aleatoric";

export function VisitsPage() {
  const lang = useSessionStore((s) => s.lang);
  const navigate = useNavigate();

  const [visits, setVisits] = useState<VisitSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLoadingText, setShowLoadingText] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [uncertaintyFilter, setUncertaintyFilter] =
    useState<UncertaintyFilter>("all");

  useEffect(() => {
    const timer = window.setTimeout(() => setShowLoadingText(true), 150);
    let cancelled = false;

    async function load() {
      try {
        const baseVisits = await staticSource.listVisits();
        let localVisits: VisitSummary[] = [];
        const feedbackMap = new Map<string, "agreed" | "corrected">();

        try {
          const [savedVisits, savedFeedback] = await Promise.all([
            localStore.listVisits(),
            localStore.listFeedback(),
          ]);
          for (const fb of savedFeedback) {
            feedbackMap.set(fb.visitId, fb.agrees ? "agreed" : "corrected");
          }
          const baseIds = new Set(baseVisits.map((v) => v.id));
          localVisits = savedVisits
            .filter((v) => !baseIds.has(v.id))
            .map((v) => ({
              id: v.id,
              age: v.intake.age,
              symptomsShort: v.intake.notes?.slice(0, 48) || "intake recorded",
              triage: v.triage.value,
              uncertainty: v.reads.image.uncertainty,
              feedback: feedbackMap.get(v.id) ?? "none",
              archetype: "local",
            }));
        } catch {
          // IndexedDB unavailable; continue with static visits only.
        }

        if (cancelled) return;
        const merged = [...baseVisits, ...localVisits].map((v) => ({
          ...v,
          feedback: feedbackMap.get(v.id) ?? v.feedback,
        }));
        setVisits(sortVisits(merged));
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError(t("state.loadError", lang));
          setLoading(false);
        }
      } finally {
        window.clearTimeout(timer);
      }
    }

    void load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [lang]);

  const filtered = useMemo(() => {
    return visits.filter((v) => {
      if (statusFilter !== "all" && v.triage !== statusFilter) {
        return false;
      }
      if (uncertaintyFilter === "epistemic") {
        return v.uncertainty.epistemic >= v.uncertainty.aleatoric;
      }
      if (uncertaintyFilter === "aleatoric") {
        return v.uncertainty.aleatoric > v.uncertainty.epistemic;
      }
      return true;
    });
  }, [visits, statusFilter, uncertaintyFilter]);

  const clearFilters = () => {
    setStatusFilter("all");
    setUncertaintyFilter("all");
  };

  const activeFilterNames: string[] = [];
  if (statusFilter !== "all") {
    activeFilterNames.push(t(`triage.${statusFilter}`, lang));
  }
  if (uncertaintyFilter !== "all") {
    activeFilterNames.push(t(`visits.filter.${uncertaintyFilter}`, lang));
  }

  return (
    <section className="visits-page">
      <div className="visits-header">
        <h1>{t("visits.heading", lang)}</h1>

        <div className="visits-controls">
          <div className="filter-field">
            <label htmlFor="filter-status">
              {t("visits.filter.status", lang)}
            </label>
            <select
              id="filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            >
              <option value="all">{t("visits.filter.all", lang)}</option>
              <option value="rescan">{t("triage.rescan", lang)}</option>
              <option value="refer_uncertain">
                {t("triage.refer_uncertain", lang)}
              </option>
              <option value="refer_flagged">
                {t("triage.refer_flagged", lang)}
              </option>
              <option value="no_flag">{t("triage.no_flag", lang)}</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="filter-uncertainty">
              {t("visits.filter.uncertainty", lang)}
            </label>
            <select
              id="filter-uncertainty"
              value={uncertaintyFilter}
              onChange={(e) =>
                setUncertaintyFilter(e.target.value as UncertaintyFilter)
              }
            >
              <option value="all">{t("visits.filter.all", lang)}</option>
              <option value="epistemic">
                {t("visits.filter.epistemic", lang)}
              </option>
              <option value="aleatoric">
                {t("visits.filter.aleatoric", lang)}
              </option>
            </select>
          </div>

          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate("/visit/new/intake")}
          >
            {t("visits.newVisit", lang)}
          </button>
        </div>
      </div>

      {loading && showLoadingText && <p>{t("state.loading", lang)}</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <div className="visits-empty">
          <p>
            {t("visits.empty", lang)}
            {activeFilterNames.length > 0
              ? ` (${activeFilterNames.join(", ")})`
              : ""}
          </p>
          <button
            type="button"
            className="btn-secondary"
            onClick={clearFilters}
          >
            {t("visits.clearFilters", lang)}
          </button>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="visits-table-wrap">
          <table className="visits-table">
            <thead>
              <tr>
                <th scope="col">{t("visits.col.visit", lang)}</th>
                <th scope="col">{t("visits.col.age", lang)}</th>
                <th scope="col">{t("visits.col.symptoms", lang)}</th>
                <th scope="col">{t("visits.col.triage", lang)}</th>
                <th scope="col">{t("visits.col.uncertainty", lang)}</th>
                <th scope="col">{t("visits.col.feedback", lang)}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((v) => {
                const targetPath =
                  v.triage === "rescan"
                    ? `/visit/${encodeURIComponent(v.id)}/scan`
                    : `/visit/${encodeURIComponent(v.id)}/result`;
                const isEmphasized =
                  v.triage === "rescan" || v.triage === "refer_flagged";

                return (
                  <tr key={v.id}>
                    <td>
                      <Link to={targetPath} className="visit-id-link">
                        {v.id}
                      </Link>
                    </td>
                    <td className="num">{v.age}</td>
                    <td>{v.symptomsShort}</td>
                    <td
                      className={`visits-triage-cell${isEmphasized ? " is-emphasized" : ""}`}
                    >
                      {t(`triage.${v.triage}`, lang)}
                    </td>
                    <td>
                      <CompactUncertaintyBar
                        uncertainty={v.uncertainty}
                        lang={lang}
                      />
                    </td>
                    <td>{t(`visits.feedback.${v.feedback}`, lang)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
