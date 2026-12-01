import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { LanguageSwitch } from "../components/shell/LanguageSwitch";
import { VisitStepStrip } from "../components/shell/VisitStepStrip";
import { staticSource } from "../data/adapter";
import { localStore } from "../data/db";
import type {
  IntakeForm,
  Severity,
  SymptomKey,
  VisitDetail,
} from "../data/types";
import { t } from "../i18n/t";
import { useSessionStore } from "../state/useSessionStore";
import "./IntakePage.css";

const DRAFT_KEY = "second-read-new-intake-draft";

const SYMPTOM_KEYS: SymptomKey[] = [
  "dysmenorrhea",
  "deep_dyspareunia",
  "chronic_pelvic_pain",
  "painful_bowel_movements",
  "urinary_symptoms_cyclical",
  "trouble_conceiving",
];

const SEVERITIES: Severity[] = [0, 1, 2, 3];

const TREATMENT_OPTIONS: { value: string; labelKey: "treatment.nsaids" | "treatment.oral_contraceptives" | "treatment.tranexamic_acid" | "treatment.heat_therapy" }[] = [
  { value: "NSAIDs", labelKey: "treatment.nsaids" },
  { value: "oral contraceptives", labelKey: "treatment.oral_contraceptives" },
  { value: "tranexamic acid", labelKey: "treatment.tranexamic_acid" },
  { value: "heat therapy", labelKey: "treatment.heat_therapy" },
];

function defaultIntake(lang: "en" | "hi"): IntakeForm {
  return {
    language: lang,
    age: 30,
    menarcheAge: 13,
    cycle: "regular",
    symptoms: {
      dysmenorrhea: 0,
      deep_dyspareunia: 0,
      chronic_pelvic_pain: 0,
      painful_bowel_movements: 0,
      urinary_symptoms_cyclical: 0,
      trouble_conceiving: 0,
    },
    painScore: 3,
    monthsSinceOnset: 6,
    treatmentsTried: [],
    notes: "",
    priorSurgeryFindings: "",
  };
}

export function IntakePage() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const lang = useSessionStore((s) => s.lang);
  const navigate = useNavigate();

  const [form, setForm] = useState<IntakeForm>(() => {
    if (isNew) {
      try {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) return JSON.parse(saved) as IntakeForm;
      } catch {
        // Ignore storage read failure
      }
    }
    return defaultIntake(lang);
  });

  const [existingVisit, setExistingVisit] = useState<VisitDetail | null>(null);
  const [storageWarning, setStorageWarning] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(isNew);

  useEffect(() => {
    if (isNew) return;
    let cancelled = false;
    async function load() {
      try {
        const local = await localStore.getVisit(id);
        const visit = local ?? (await staticSource.getVisit(id));
        if (!cancelled) {
          setExistingVisit(visit);
          setForm(visit.intake);
          setLoaded(true);
        }
      } catch {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const persistForm = (next: IntakeForm) => {
    setForm(next);
    if (isNew) {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      } catch {
        setStorageWarning(true);
      }
    } else if (existingVisit) {
      const updated: VisitDetail = { ...existingVisit, intake: next };
      setExistingVisit(updated);
      void localStore.saveVisit(updated).catch(() => setStorageWarning(true));
    }
  };

  const updateSymptom = (sym: SymptomKey, sev: Severity) => {
    persistForm({
      ...form,
      symptoms: { ...form.symptoms, [sym]: sev },
    });
  };

  const toggleTreatment = (val: string) => {
    const exists = form.treatmentsTried.includes(val);
    const next = exists
      ? form.treatmentsTried.filter((tItem) => tItem !== val)
      : [...form.treatmentsTried, val];
    persistForm({ ...form, treatmentsTried: next });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(form.age) || form.age < 12 || form.age > 65) {
      setAgeError(t("intake.ageError", lang));
      return;
    }
    setAgeError(null);

    const finalForm: IntakeForm = { ...form, language: lang };

    try {
      if (isNew) {
        // Pick a synthetic scan template (an inadequate_scan visit if available so re-scan can be demonstrated)
        const list = await staticSource.listVisits();
        const templateSummary =
          list.find((v) => v.archetype === "inadequate_scan") ?? list[0];
        if (!templateSummary) {
          throw new Error("No template visits available");
        }
        const template = await staticSource.getVisit(templateSummary.id);
        const savedLocal = await localStore.listVisits();
        const nextNum = 49 + savedLocal.length;
        const newId = `SR-${String(nextNum).padStart(4, "0")}`;
        const newVisit: VisitDetail = {
          ...template,
          id: newId,
          intake: finalForm,
        };
        await localStore.saveVisit(newVisit);
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {
          // Ignore
        }
        navigate(`/visit/${encodeURIComponent(newId)}/scan`);
      } else if (existingVisit) {
        await localStore.saveVisit({ ...existingVisit, intake: finalForm });
        navigate(`/visit/${encodeURIComponent(existingVisit.id)}/scan`);
      }
    } catch {
      setStorageWarning(true);
    }
  };

  if (!loaded) {
    return (
      <section className="intake-page">
        <p>{t("state.loading", lang)}</p>
      </section>
    );
  }

  return (
    <section className="intake-page">
      <div className="intake-header">
        <h1>
          {isNew
            ? t("intake.headingNew", lang)
            : t("intake.headingEdit", lang, { id, age: form.age })}
        </h1>
        <LanguageSwitch />
      </div>

      <VisitStepStrip
        visitId={isNew ? "new" : id}
        current="intake"
        lang={lang}
        canNavigate={!isNew}
      />

      {storageWarning && (
        <p className="form-error" role="alert">
          {t("state.storageUnavailable", lang)}
        </p>
      )}

      <div className="intake-surface">
        <form className="intake-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="intake-age" className="form-label">
              {t("intake.age", lang)}
              <span className="form-required">
                ({t("intake.required", lang)})
              </span>
            </label>
            <input
              id="intake-age"
              type="number"
              min={12}
              max={65}
              required
              className="form-input num"
              value={Number.isNaN(form.age) ? "" : form.age}
              onChange={(e) =>
                persistForm({ ...form, age: Number(e.target.value) })
              }
            />
            {ageError && (
              <span className="form-error" role="alert">
                {ageError}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="intake-menarche" className="form-label">
              {t("intake.menarcheAge", lang)}
            </label>
            <input
              id="intake-menarche"
              type="number"
              min={8}
              max={20}
              className="form-input num"
              value={form.menarcheAge ?? ""}
              onChange={(e) =>
                persistForm({
                  ...form,
                  menarcheAge: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                })
              }
            />
          </div>

          <fieldset className="form-field fieldset-reset">
            <legend className="form-label">{t("intake.cycle", lang)}</legend>
            <div className="radio-row">
              {(["regular", "irregular", "unsure"] as const).map((c) => (
                <label key={c} className="radio-pill-label">
                  <input
                    type="radio"
                    name="cycle"
                    value={c}
                    checked={form.cycle === c}
                    onChange={() => persistForm({ ...form, cycle: c })}
                  />
                  <span>{t(`intake.cycle.${c}`, lang)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-field">
            <span className="form-label">{t("intake.symptoms", lang)}</span>
            <div className="symptom-grid-wrap">
              <table className="symptom-grid">
                <thead>
                  <tr>
                    <th scope="col">{t("intake.symptoms", lang)}</th>
                    {SEVERITIES.map((sev) => (
                      <th key={sev} scope="col">
                        {t(`intake.severity.${sev}`, lang)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {SYMPTOM_KEYS.map((sym) => (
                    <tr key={sym}>
                      <td>{t(`symptom.${sym}`, lang)}</td>
                      {SEVERITIES.map((sev) => (
                        <td key={sev}>
                          <label
                            className="symptom-radio-cell"
                            aria-label={`${t(`symptom.${sym}`, lang)}: ${t(`intake.severity.${sev}`, lang)}`}
                          >
                            <input
                              type="radio"
                              name={`sym-${sym}`}
                              checked={form.symptoms[sym] === sev}
                              onChange={() => updateSymptom(sym, sev)}
                            />
                          </label>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="intake-pain" className="form-label">
              {t("intake.painScore", lang)}
            </label>
            <div className="pain-range-row">
              <input
                id="intake-pain"
                type="range"
                min={0}
                max={10}
                step={1}
                value={form.painScore}
                onChange={(e) =>
                  persistForm({ ...form, painScore: Number(e.target.value) })
                }
              />
              <span className="pain-range-val num">{form.painScore}</span>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="intake-months" className="form-label">
              {t("intake.monthsSinceOnset", lang)}
            </label>
            <input
              id="intake-months"
              type="number"
              min={0}
              max={360}
              className="form-input num"
              value={form.monthsSinceOnset ?? ""}
              onChange={(e) =>
                persistForm({
                  ...form,
                  monthsSinceOnset: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                })
              }
            />
          </div>

          <fieldset className="form-field fieldset-reset">
            <legend className="form-label">
              {t("intake.treatmentsTried", lang)}
            </legend>
            <div className="checkbox-list">
              {TREATMENT_OPTIONS.map((opt) => (
                <label key={opt.value} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={form.treatmentsTried.includes(opt.value)}
                    onChange={() => toggleTreatment(opt.value)}
                  />
                  <span>{t(opt.labelKey, lang)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="form-field">
            <label htmlFor="intake-notes" className="form-label">
              {t("intake.notes", lang)}
            </label>
            <textarea
              id="intake-notes"
              rows={3}
              className="form-textarea"
              value={form.notes ?? ""}
              onChange={(e) => persistForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label htmlFor="intake-surgery" className="form-label">
              {t("intake.priorSurgery", lang)}
            </label>
            <input
              id="intake-surgery"
              type="text"
              className="form-input form-input-wide"
              value={form.priorSurgeryFindings ?? ""}
              onChange={(e) =>
                persistForm({
                  ...form,
                  priorSurgeryFindings: e.target.value,
                })
              }
            />
            <span className="form-help">
              {t("intake.priorSurgeryHelp", lang)}
            </span>
          </div>

          <div className="intake-actions">
            <button type="submit" className="btn-primary">
              {t("intake.continueToScan", lang)}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
