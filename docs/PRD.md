# PRD: Second Read (working title), v0.2

A research prototype of an uncertainty-aware triage decision-support tool for early endometriosis detection, built for low-resource clinics. It guides the scan, estimates lesion presence and location from transvaginal ultrasound (TVUS) and a short symptom form, says how far to trust the result, and turns that into a plain referral action.

Basis: the Chanakya Fellowship proposal "Uncertainty-Aware AI Triage for Early Endometriosis Detection" (IITI DRISHTI CPS Foundation). v0.2 supersedes v0.1, which assumed a specialist reading workstation.

---

## 1. Purpose

Make the proposal's argument visible in a 5-minute demo and give a clinical advisor something concrete to react to before real data exists.

| Proposal element | What the prototype shows |
|---|---|
| Triage at the point of care, often by non-specialists | A visit flow for a sonographer, GP, or nurse: intake form, scan session, result, referral summary |
| Scan-quality module closing the loop (cyber layer acts on the physical process) | Per-frame quality feedback during the scan session that tells the operator to re-acquire specific views |
| Calibrated uncertainty separating ambiguous cases or poor images (aleatoric) from rarely seen cases (epistemic) | Split uncertainty bar tied to a plain action; conformal sets per lesion label |
| Edge deployment, no internet, local data | Installable offline app; all data stays in the browser's local storage; no network calls |
| English and Hindi forms | Full language switch in the intake form, result, and referral summary |
| Multimodal fusion (image + symptom form) | Stage 2: modality toggle and linked highlights between form fields and image regions |
| rASRM stage (stretch) | Stage 3: ordinal stage with conformal set, behind a flag |
| Clinician corrections and later surgical findings feed recalibration | Feedback capture and export for recalibration |
| Trust through confidence reporting and attention overlays | Overlay modes, reader-plausibility capture |

### Non-goals
- Not a clinical product and makes no clinical performance claims. Results on public data validate methods, not clinical TVUS performance (as the proposal states).
- No real patient data in v0. No DICOM, HL7/FHIR, or ABDM integration in v0; a referral-summary export in a FHIR-shaped JSON stub is allowed as a P2 demonstration, labeled unvalidated.
- No real probe integration. The scan session simulates acquisition by stepping through recorded synthetic frames.
- No model training inside the app.

### Honesty requirement (hard constraint)
Every screen carries a persistent plain-language banner: cases are synthetic and outputs are simulated. A negative or "no flag" result must never read as a rule-out. Copy states that the clinician decides and that symptoms alone can justify referral.

---

## 2. Users

**Primary: the point-of-care operator.** Sonographer, radiologist, or gynecologist in a district hospital, community health centre, or small diagnostic centre. May not be an endometriosis specialist. Scans and interprets. Needs to know whether the image is good enough and whether to refer.

**Supporting: GP, nurse, community health worker.** Collects symptom history, decides on referral. Not an imaging expert. Needs plain language, Hindi, and a printable referral summary.

**Downstream: specialist centre.** Receives the referral summary. Reads it, does not operate the tool.

**Reviewers and collaborators:** clinical advisor, co-authors, evaluators. Use the evaluation view and feedback exports.

Environment: modest hardware (older laptop or tablet), uncertain power and connectivity, shared rooms, mixed digital literacy.

---

## 3. Staging of the build (mirrors the proposal)

The proposal's minimum viable result is a calibrated image baseline with uncertainty and triage logic. Fusion builds on it; stage prediction is a stretch goal. The prototype is built in the same order and gates later features behind flags.

| Stage | Contents | Status |
|---|---|---|
| 1. MVP | Scan quality module, image-only lesion read, split uncertainty, per-label conformal sets, triage logic, referral summary, offline, EN/HI, feedback capture | Build first |
| 2. Fusion | Intake form as model input, modality toggle (image / form / fused), linked highlights, leakage check, ablation view | Build second |
| 3. Stretch | rASRM stage prediction, ordinal strip, conformal stage set | Build last, behind flag |

---

## 4. User stories

1. As an operator, I see which views I still need and whether each frame is adequate, so I can re-scan before the patient leaves.
2. As a nurse or GP, I fill a short symptom and menstrual-history form in English or Hindi.
3. As an operator, I see a triage action in plain words with the reason, not a bare probability.
4. As an operator, I see how far to trust the result and why: poor or ambiguous image versus a case the model has rarely seen.
5. As an operator, I see which parts of the image the model used, and in Stage 2 which form answers.
6. As a GP, I print or export a bilingual referral summary.
7. As a clinician, I record whether I agree with the triage action and, later, the surgical finding, so the model can be recalibrated.
8. As a clinician, I can open a visit offline with no internet.
9. As a collaborator, I can open an evaluation view with calibration, coverage, uncertainty validity, and ablations.

---

## 5. Priorities

### P0 (Stage 1; no credible demo without these)
- Visit list (today's patients) with triage status.
- Intake form, EN/HI, with leak-audited fields marked.
- Scan session with per-frame quality feedback and required-views checklist.
- Result screen: image with overlays, lesion findings with conformal call (present / absent / unclear), split uncertainty, triage action with reason.
- Referral summary (printable).
- Offline install, local storage, no network calls.
- Persistent synthetic-data banner.

### P1
- Feedback capture (agree/correct, later surgical finding), export JSON/CSV.
- Evaluation view (Stage 1 charts: reliability, coverage, risk-coverage, uncertainty vs error).
- Coverage control (80/90/95).
- Stage 2 fusion: modality toggle, linked highlights between form fields and image regions, leakage check, ablation table.

### P2
- Stage 3 rASRM stage strip with conformal set.
- Reader-plausibility capture for attention (needs clinical advisor).
- FHIR-shaped JSON export stub.
- Optional device PIN lock for local data.
- Keyboard shortcuts.

---

## 6. Functional requirements

### FR-1 Visit list
Table of synthetic visits (40 to 60) for "today". Columns: visit ID, age, symptoms (short), triage status, uncertainty (compact split bar), recorded-feedback status. Default sort: needs attention first (`rescan`, then `refer_uncertain`, then `refer_flagged`, then `no_flag`). Filters: triage status, uncertainty type, language. "New visit" starts the flow (creates a blank visit from a chosen synthetic scan).

### FR-2 Intake form (EN/HI)
Fields: age, age at first period, cycle (regular / irregular / unsure), symptom checklist with severity (none / mild / moderate / severe) for dysmenorrhea, deep dyspareunia, chronic pelvic pain, painful bowel movements around periods, urinary symptoms around periods, trouble conceiving; pain score 0 to 10; months since symptoms began; treatments tried; free-text "anything else" (short). A field "Previous surgery findings" is marked as potential label leakage: it is collected but excluded from the model by default, with a one-line explanation. Language switch is always visible. Hindi strings flagged `TODO(clinical-review)` until a native-speaking clinician approves.

### FR-3 Scan session (the closed loop)
- Steps through 4 to 8 synthetic frames in order, as if the probe is moving.
- For each frame shows adequacy and the reason in one sentence ("Left ovary is not clearly visible.").
- A required-views checklist (config, `TODO(clinical-review)`): for example uterus sagittal, left ovary, right ovary, posterior compartment. Views tick off when a frame meets quality.
- If a view is missing or inadequate, the primary action is "Re-scan this view". The operator can accept an inadequate view anyway; if so the result is marked "Limited image" and the triage action cannot be `no_flag`.
- Quality is simulated but typed (`shadowing`, `low_contrast`, `motion_blur`, `poor_coupling`, `structure_not_visible`).

### FR-4 Result screen
Layout and components per `DESIGN.md`. Contains:
- Image with overlay modes (off, lesion regions, attention, both).
- **Findings**: five labels (ovarian endometrioma, deep infiltrating, superficial peritoneal, bowel, bladder), each with probability, short interval, and conformal call: present, absent, or unclear.
- **Uncertainty**: epistemic and aleatoric split bar with defer threshold and two plain-language lines.
- **Triage action** with reason and a "Why this action" disclosure showing the rule.
- **Referral summary** button.

### FR-5 Triage logic
Actions: `rescan`, `refer_flagged`, `refer_uncertain`, `no_flag`. Rules in `ARCHITECTURE.md` section 4. Every action has an explanation sentence; none states a diagnosis. `no_flag` always carries: "This does not rule out endometriosis. Refer on symptoms if you are concerned."

### FR-6 Referral summary
One printable page, English and Hindi side by side or switchable: visit ID, age, symptoms, findings with conformal calls, uncertainty summary, triage action and reason, image-quality note, representative frame(s), date, and the research-prototype disclaimer. Print stylesheet; export as PDF via the browser.

### FR-7 Feedback capture (recalibration loop)
On any visit: "I agree with this triage action" / "I do not agree" with corrected action and reason. Separate later entry for surgical findings (date, findings per label, stage if known). Stored locally; export JSON for recalibration. A small counter shows how many labeled outcomes are waiting for recalibration.

### FR-8 Evaluation view
Static, precomputed from fixtures. Stage 1: reliability diagram with ECE, empirical vs target coverage, risk-coverage curve, uncertainty vs error. Stage 2: image-only / form-only / fused ablation table with CIs, attention sensibility. Stage 3: quadratic-weighted kappa for stage. Titles state the question each chart answers. Page header repeats that results validate methods, not clinical TVUS performance.

### FR-9 Stage 2 fusion features (P1)
- Modality toggle: image only / form only / fused; unused input dims to 40%.
- Linked highlights: hover or focus a form answer to light the linked image region and the reverse; pin to keep.
- Leakage check: mask a field or phrase and re-read; show the before/after and a warning if the action or findings change.

### FR-10 Stage 3 stage prediction (P2, flagged)
Ordinal strip I to IV with probabilities, conformal set bracket and coverage sentence. Labeled "Experimental".

### FR-11 Offline and local data
Installable PWA; service worker caches the app and data; visits and feedback in IndexedDB; no network calls at runtime; clear "Data stays on this device" statement in About and in the footer of the referral summary. "Delete all local data" control.

---

## 7. Non-functional requirements

- **Hardware floor:** runs smoothly on a low-end laptop or tablet (about 4 GB RAM) at 1024 px width and above. Target first load under 3 s from cache, case switch under 200 ms (to be measured, not assumed).
- **Offline:** every feature in Stage 1 works with the network disabled.
- **Languages:** English and Hindi, full parity. Devanagari rendered with a matched font; no clipped glyphs; line heights adjusted.
- **Accessibility:** WCAG 2.2 AA, touch targets at least 44 px, keyboard operable, no color-only encoding, reduced-motion respected.
- **Privacy:** no analytics, no third-party scripts, fonts self-hosted, no data leaves the device.

---

## 8. Success criteria

1. A non-specialist, shown it cold, completes a visit (form, scan with one forced re-scan, result, referral summary) in under 8 minutes.
2. A clinical advisor can explain, in their own words, what "refer: result uncertain" means and why it differs from "refer: findings flagged".
3. The app works fully offline in Hindi and English.
4. No screen can be mistaken for real patient data or a validated tool, and no `no_flag` result reads as a rule-out.
5. The design passes the anti-slop checklist in `AGENTS.md`.

---

## 9. Risks and open questions

| Risk / question | Mitigation / owner |
|---|---|
| Public datasets in the proposal (GLENDA v1.5, ENID) are laparoscopic, not TVUS | Used only as a methods testbed; prototype states this; clinical TVUS validation needs the hospital partner |
| `no_flag` misread as a rule-out | Mandatory disclaimer sentence; action name avoids "negative" or "clear" |
| Simulated outputs look authoritative | Persistent banner; generator documents method; evaluation labeled simulated |
| Hindi medical terminology | Native-speaking clinician review of all strings before any demo to patients or clinics |
| Required-views list and quality thresholds | Clinical advisor input; config-driven |
| Operator over-trust or alert fatigue | Few actions, one reason each, no blinking or alarms; track agreement via feedback capture |
| Selection bias: surgery-confirmed cohorts skew symptomatic | Stated on About; dataset-section research question |
| The proposal's evaluation line merges quadratic-weighted kappa and ECE in one phrase | Treated here as two separate metrics: QWK for stage (Stage 3), ECE for calibration; confirm with the proposal author |
