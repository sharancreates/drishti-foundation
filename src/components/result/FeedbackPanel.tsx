import { useEffect, useState, type FormEvent } from "react";
import { config } from "../../data/config";
import { localStore } from "../../data/db";
import type { Feedback, Finding, Stage, Triage } from "../../data/types";
import { t, type I18nKey, type Lang } from "../../i18n/t";
import "./FeedbackPanel.css";

interface FeedbackPanelProps {
  visitId: string;
  lang: Lang;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function FeedbackPanel({ visitId, lang }: FeedbackPanelProps) {
  const [mode, setMode] = useState<"idle" | "disagree" | "surgical">("idle");
  const [correctedTriage, setCorrectedTriage] =
    useState<Triage>("refer_uncertain");
  const [reason, setReason] = useState("");
  const [surgicalDate, setSurgicalDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [surgicalFindings, setSurgicalFindings] = useState<Finding[]>([]);
  const [surgicalStage, setSurgicalStage] = useState<string>("");
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [awaitingCount, setAwaitingCount] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const refreshCount = async () => {
    try {
      const items = await localStore.listFeedback();
      setAwaitingCount(items.length);
    } catch {
      // Ignore storage error
    }
  };

  useEffect(() => {
    void refreshCount();
  }, [visitId]);

  const handleAgree = async () => {
    const fb: Feedback = {
      visitId,
      at: new Date().toISOString(),
      agrees: true,
    };
    await localStore.saveFeedback(fb);
    setMode("idle");
    setSavedMessage(t("feedback.saved", lang));
    await refreshCount();
  };

  const handleSaveCorrection = async (e: FormEvent) => {
    e.preventDefault();
    const fb: Feedback = {
      visitId,
      at: new Date().toISOString(),
      agrees: false,
      correctedTriage,
      reason: reason.trim() || undefined,
    };
    await localStore.saveFeedback(fb);
    setMode("idle");
    setSavedMessage(t("feedback.saved", lang));
    await refreshCount();
  };

  const handleSaveSurgical = async (e: FormEvent) => {
    e.preventDefault();
    const existing = await localStore.listFeedback();
    const prev = existing.find((f) => f.visitId === visitId);
    const fb: Feedback = {
      visitId,
      at: new Date().toISOString(),
      agrees: prev?.agrees ?? true,
      correctedTriage: prev?.correctedTriage,
      reason: prev?.reason,
      surgicalFinding: {
        date: surgicalDate,
        findings: surgicalFindings,
        stage: surgicalStage ? (Number(surgicalStage) as Stage) : undefined,
      },
    };
    await localStore.saveFeedback(fb);
    setMode("idle");
    setSavedMessage(t("feedback.saved", lang));
    await refreshCount();
  };

  const toggleSurgicalFinding = (f: Finding) => {
    setSurgicalFindings((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  };

  const handleExportJson = async () => {
    const blob = await localStore.exportFeedback();
    downloadBlob(blob, "second-read-feedback.json");
  };

  const handleExportCsv = async () => {
    const blob = await localStore.exportFeedbackCsv();
    downloadBlob(blob, "second-read-feedback.csv");
  };

  const handleDeleteAll = async () => {
    await localStore.deleteAll();
    setConfirmDelete(false);
    setSavedMessage(t("feedback.deleted", lang));
    await refreshCount();
  };

  return (
    <div className="feedback-panel">
      <h2 className="result-section-heading">{t("feedback.heading", lang)}</h2>

      <div className="feedback-buttons">
        <button
          type="button"
          className="btn-secondary"
          onClick={() => void handleAgree()}
        >
          {t("feedback.agree", lang)}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setMode(mode === "disagree" ? "idle" : "disagree")}
        >
          {t("feedback.disagree", lang)}
        </button>
        <button
          type="button"
          className="btn-text"
          onClick={() => setMode(mode === "surgical" ? "idle" : "surgical")}
        >
          {t("feedback.addSurgical", lang)}
        </button>
      </div>

      {savedMessage && (
        <p className="feedback-status" role="status">
          {savedMessage}
        </p>
      )}

      {mode === "disagree" && (
        <form className="feedback-subform" onSubmit={handleSaveCorrection}>
          <div className="form-field">
            <label htmlFor="fb-corrected" className="form-label">
              {t("feedback.correctedAction", lang)}
            </label>
            <select
              id="fb-corrected"
              value={correctedTriage}
              onChange={(e) => setCorrectedTriage(e.target.value as Triage)}
            >
              <option value="rescan">{t("triage.rescan", lang)}</option>
              <option value="refer_flagged">
                {t("triage.refer_flagged", lang)}
              </option>
              <option value="refer_uncertain">
                {t("triage.refer_uncertain", lang)}
              </option>
              <option value="no_flag">{t("triage.no_flag", lang)}</option>
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="fb-reason" className="form-label">
              {t("feedback.reasonOptional", lang)}
            </label>
            <textarea
              id="fb-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div>
            <button type="submit" className="btn-secondary">
              {t("feedback.saveCorrection", lang)}
            </button>
          </div>
        </form>
      )}

      {mode === "surgical" && (
        <form className="feedback-subform" onSubmit={handleSaveSurgical}>
          <div className="form-field">
            <label htmlFor="fb-surg-date" className="form-label">
              {t("feedback.surgicalDate", lang)}
            </label>
            <input
              id="fb-surg-date"
              type="date"
              value={surgicalDate}
              onChange={(e) => setSurgicalDate(e.target.value)}
            />
          </div>
          <fieldset className="form-field fieldset-reset">
            <legend className="form-label">
              {t("feedback.surgicalFindings", lang)}
            </legend>
            <div className="checkbox-list">
              {config.findings.map((f) => (
                <label key={f} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={surgicalFindings.includes(f)}
                    onChange={() => toggleSurgicalFinding(f)}
                  />
                  <span>{t(`finding.${f}` as I18nKey, lang)}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="form-field">
            <label htmlFor="fb-surg-stage" className="form-label">
              {t("feedback.surgicalStage", lang)}
            </label>
            <select
              id="fb-surg-stage"
              value={surgicalStage}
              onChange={(e) => setSurgicalStage(e.target.value)}
            >
              <option value="">{t("feedback.stageUnknown", lang)}</option>
              <option value="1">I</option>
              <option value="2">II</option>
              <option value="3">III</option>
              <option value="4">IV</option>
            </select>
          </div>
          <div>
            <button type="submit" className="btn-secondary">
              {t("feedback.saveSurgical", lang)}
            </button>
          </div>
        </form>
      )}

      <div className="feedback-meta-row">
        <span className="num">
          {t("feedback.awaitingCount", lang, { count: awaitingCount })}
        </span>
        <div className="feedback-export-row">
          <button
            type="button"
            className="btn-text"
            onClick={() => void handleExportJson()}
          >
            {t("feedback.exportJson", lang)}
          </button>
          <button
            type="button"
            className="btn-text"
            onClick={() => void handleExportCsv()}
          >
            {t("feedback.exportCsv", lang)}
          </button>
          {!confirmDelete ? (
            <button
              type="button"
              className="btn-text feedback-danger-btn"
              onClick={() => setConfirmDelete(true)}
            >
              {t("feedback.deleteAll", lang)}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn-text feedback-danger-btn"
                onClick={() => void handleDeleteAll()}
              >
                {t("feedback.confirmDelete", lang)}
              </button>
              <button
                type="button"
                className="btn-text"
                onClick={() => setConfirmDelete(false)}
              >
                {t("feedback.cancel", lang)}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
