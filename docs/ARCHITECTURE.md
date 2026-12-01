# ARCHITECTURE.md: Second Read, v0.2

Technical spec for Phase 1 (offline front-end prototype on synthetic data with simulated model outputs). Phase 2 (real model on a local edge device) is in `ML_PIPELINE.md` and plugs in behind the same `DataSource` and `Predictor` interfaces.

---

## 1. Stack

| Layer | Choice | Notes |
|---|---|---|
| App | Vite + React 18 + TypeScript (strict) | SPA, no SSR |
| Offline | `vite-plugin-pwa` (service worker, installable) | Precache app shell and `/data`; no runtime network calls |
| Local storage | IndexedDB via `idb` | Visits, feedback, language, settings |
| i18n | Minimal in-house `t(key)` with `en.json`, `hi.json` | No heavy i18n library; missing keys fail the test suite |
| Routing | React Router | `/`, `/visit/:id/intake`, `/visit/:id/scan`, `/visit/:id/result`, `/visit/:id/referral`, `/evaluation`, `/about` |
| State | Zustand | UI state (language, overlay, coverage, modality, hover/pin) |
| Styling | CSS variables from `DESIGN.md`; plain CSS or CSS Modules | No default palettes |
| Charts | D3 scales and axes rendering into React-owned SVG | |
| Image viewer | Hand-rolled zoom/pan on canvas or SVG overlay | |
| Data (Phase 1) | Static JSON + PNG from `scripts/generate_data.py` | In `public/data/` |
| Inference (Phase 2) | Option A: ONNX Runtime Web (WASM) in the browser. Option B: local Python service on an edge device (laptop, mini-PC, Jetson-class) on the clinic LAN | Both behind `Predictor`; decide after a latency test on target hardware |
| Tests | Vitest (logic, i18n completeness), Playwright (smoke flows, including offline) | |
| Fonts | Atkinson Hyperlegible Next (Latin) + Noto Sans Devanagari, self-hosted | |

### Repo layout
```
second-read/
  AGENTS.md
  docs/            PRD.md  DESIGN.md  ARCHITECTURE.md  ML_PIPELINE.md  BUILD_PROMPTS.md
  scripts/         generate_data.py  requirements.txt
  public/data/     visits.index.json  visits/SR-0001.json  images/...  eval.json
  src/
    data/          types.ts  adapter.ts  predictor.ts  rules.ts  config.ts  db.ts
    i18n/          en.json  hi.json  t.ts
    state/         useSessionStore.ts
    components/    viewer/ intake/ scan/ result/ referral/ visits/ eval/ shell/
    routes/        styles/
  tests/
```

---

## 2. Data model (`src/data/types.ts`)

```ts
export type Lang = "en" | "hi";
export type Finding =
  | "ovarian_endometrioma" | "deep_infiltrating" | "superficial_peritoneal" | "bowel" | "bladder";
export type Stage = 1 | 2 | 3 | 4;                   // Stage 3 feature, flagged
export type Modality = "fused" | "image" | "form";
export type Triage = "rescan" | "refer_flagged" | "refer_uncertain" | "no_flag";
export type Call = "present" | "absent" | "unclear";  // conformal set: {present}, {absent}, both

export interface UncertaintySplit {
  epistemic: number;     // 0..1 normalized
  aleatoric: number;     // 0..1 normalized
  total: number;
  method: "evidential" | "deep_ensemble" | "simulated";
}

// ---- Intake ----
export type Severity = 0 | 1 | 2 | 3;                // none, mild, moderate, severe
export type SymptomKey =
  | "dysmenorrhea" | "deep_dyspareunia" | "chronic_pelvic_pain"
  | "painful_bowel_movements" | "urinary_symptoms_cyclical" | "trouble_conceiving";

export interface IntakeForm {
  language: Lang;
  age: number;
  menarcheAge?: number;
  cycle: "regular" | "irregular" | "unsure";
  symptoms: Record<SymptomKey, Severity>;
  painScore: number;                                  // 0..10
  monthsSinceOnset?: number;
  treatmentsTried: string[];
  notes?: string;                                     // short free text
  priorSurgeryFindings?: string;                      // leakage-audited, excluded from model by default
}

// ---- Scan and quality (the closed loop) ----
export type QualityIssue =
  | "shadowing" | "low_contrast" | "motion_blur" | "poor_coupling" | "structure_not_visible";

export interface FrameQuality {
  frame: number;
  adequate: boolean;
  score: number;                                      // 0..1
  issues: QualityIssue[];
  view?: string;                                      // required-view id this frame satisfies, if any
}
export interface RequiredView { id: string; labelKey: string; }   // from config.ts (TODO(clinical-review))

export interface ScanSession {
  frames: { src: string; width: number; height: number }[];
  quality: FrameQuality[];
  rescanAlternatives?: Record<number, { src: string; quality: FrameQuality }>;
  // frame index -> a better frame the "Re-scan" action reveals (simulates re-acquisition)
}

// ---- Regions and links ----
export interface Region {
  id: string; frame: number; label: string; finding: Finding | null;
  polygon: [number, number][];                        // normalized 0..1
  description: string;                                // alt text
}
export interface FormLink {                           // Stage 2 linking
  id: string;
  field: SymptomKey | "notes";
  start?: number; end?: number;                       // char offsets if field is free text
  links: { regionId: string; weight: number }[];
  leakageFlag?: { reason: string };
  maskedEffect?: { triage: Triage; findings: Record<Finding, { p: number }> };
}

// ---- Model reads ----
export interface FindingRead {
  p: number; lo: number; hi: number; call: Call;
}
export interface ModalityRead {
  findings: Record<Finding, FindingRead>;
  uncertainty: UncertaintySplit;
  stageProbs?: [number, number, number, number];      // Stage 3 only
}

// ---- Visit ----
export interface VisitSummary {
  id: string; age: number; symptomsShort: string;
  triage: Triage; uncertainty: UncertaintySplit;
  feedback: "none" | "agreed" | "corrected"; archetype: string;
}
export interface VisitDetail {
  id: string;
  intake: IntakeForm;
  scan: ScanSession;
  imageNote: string;                                  // one-sentence image-quality summary
  regions: Region[];
  links: FormLink[];
  attention: { frame: number; grid: number[][] }[];   // 16x16
  reads: Record<Modality, ModalityRead>;              // image is Stage 1; form and fused are Stage 2
  triage: { value: Triage; ruleId: string; reasonKey: string };
  conformal: { coverage: 0.8 | 0.9 | 0.95; setsByLabel: Record<Finding, Call> }[];
  groundTruth?: { findings: Finding[]; stage?: Stage };   // evaluation only
}

// ---- Feedback (recalibration loop) ----
export interface Feedback {
  visitId: string; at: string;
  agrees: boolean;
  correctedTriage?: Triage; reason?: string;
  surgicalFinding?: { date: string; findings: Finding[]; stage?: Stage };
}

// ---- Evaluation fixtures ----
export interface EvalFixtures {
  generatedAt: string;
  disclaimer: string;     // "Simulated. Validates methods, not clinical TVUS performance."
  n: number;
  reliability: { bins: { conf: number; acc: number; n: number }[]; ece: number };
  coverage: { target: number; empirical: number }[];
  conformalQuantiles: { coverage: 0.8 | 0.9 | 0.95; qhat: number }[];
  riskCoverage: { deferred: number; error: number }[];
  uncertaintyVsError: { bin: number; errorRate: number; n: number }[];
  ablation?: {                                        // Stage 2
    model: "image_only" | "form_only" | "fused";
    auc: Record<Finding, { mean: number; lo: number; hi: number }>;
    f1: { mean: number; lo: number; hi: number };
  }[];
  stageQwk?: { mean: number; lo: number; hi: number };   // Stage 3
}
```

---

## 3. Interfaces

```ts
export interface DataSource {
  listVisits(): Promise<VisitSummary[]>;
  getVisit(id: string): Promise<VisitDetail>;
  getEval(): Promise<EvalFixtures>;
}
export interface Predictor {                           // Phase 2
  assessFrame(img: ImageData): Promise<FrameQuality>;
  predict(input: { frames: ImageData[]; intake?: IntakeForm; modality: Modality }): Promise<ModalityRead>;
  predictMasked(input: { visitId: string; fieldIds: string[] }): Promise<ModalityRead>;
}
export interface LocalStore {                          // IndexedDB
  saveVisit(v: VisitDetail): Promise<void>;
  saveFeedback(f: Feedback): Promise<void>;
  exportFeedback(): Promise<Blob>;
  deleteAll(): Promise<void>;
}
```
Phase 1 implements `staticSource` and a `simulatedPredictor` that reads precomputed fields. Phase 2 swaps `Predictor` (ONNX in-browser or local service) without touching components.

---

## 4. Rules (`src/data/rules.ts`, `config.ts`)

Unit-test every branch. Thresholds live in `config.ts` and are shown on About.

### Per-label conformal call
For each finding, given calibrated probability `p` and the quantile `qhat` for the chosen coverage: include "present" if `p >= 1 - qhat`, include "absent" if `1 - p >= 1 - qhat`. Both in set = `unclear`; only present = `present`; only absent = `absent`. Document that Phase 2 replaces this with split conformal on a real calibration set. Set at higher coverage is never narrower than at lower coverage.

### Triage (first match wins; rule id and reason text are stored)
1. `rescan` if any required view is unmet or any accepted frame is inadequate and the operator has not overridden. If overridden, mark `limitedImage = true`; this blocks `no_flag`.
2. `refer_flagged` if any finding call is `present`.
3. `refer_uncertain` if any finding call is `unclear`, or `total >= deferThreshold` (default 0.65), or `limitedImage`.
4. `no_flag` otherwise.

`reasonKey` selects a sentence from the dictionaries and varies by dominant uncertainty:
- Epistemic dominant: "The model has seen few cases like this. Ask for an expert read."
- Aleatoric dominant: "The image or the case is ambiguous. Ask for an expert read or re-scan if possible."
- `no_flag`: "No lesion flagged. This does not rule out endometriosis. Refer on symptoms if you are concerned."

### Attention linking (Stage 2)
Zustand holds `hoverFieldId`, `hoverRegionId`, `pinned[]`. Derived: `activeRegionIds` = regions linked (weight >= 0.15) to hovered or pinned fields; `activeFieldIds` the reverse.

### Sort
`rescan`, `refer_uncertain`, `refer_flagged`, `no_flag`; within each, higher `total` first, then ID.

---

## 5. Offline and edge requirements

- Installable PWA; service worker precaches app shell, fonts, `/data`.
- Zero network requests at runtime; a Playwright test runs the full visit flow with the network blocked.
- Local data only (IndexedDB). "Delete all local data" works and is tested.
- Hardware targets to validate (not claims): a model of roughly 50 MB or less quantized, per-frame inference around 2 s or less on a low-end CPU, app usable at 4 GB RAM. Measure on the real target device before stating any of these.
- Optional P2: device PIN lock for local data.

---

## 6. Synthetic data generator: `scripts/generate_data.py`

Python 3.11, `numpy`, `Pillow`, `scipy`. Seeded and deterministic. `npm run data`.

### 6.1 Images and scan sessions
- 640x480 grayscale fan-shaped sector, speckle texture with depth attenuation, ellipses and bands for uterus, ovary, bladder, bowel. Stylized and honestly synthetic; "SYNTHETIC" burned into one corner.
- Lesions: endometrioma as hypoechoic ground-glass ellipse; deep infiltrating as irregular hypoechoic thickening; superficial as subtle texture change.
- Each visit has 4 to 8 frames mapped to required views. Quality degraders (shadowing, low contrast, motion blur, poor coupling, structure not visible) are applied to some frames. For frames that fail, generate a `rescanAlternatives` frame of the same view with better quality.

### 6.2 Intake forms and language
- Generate structured forms consistent with latent disease, with realistic noise (20% omit key symptoms; 10% misleading).
- Short free-text `notes` in English and Hindi. Hindi strings produced from a reviewed phrase bank and flagged `TODO(clinical-review)`; do not machine-generate novel clinical sentences.
- `priorSurgeryFindings` filled in the leakage archetype only.

### 6.3 Simulated model
1. Sample latent disease and findings, render image and form.
2. Image-only read: noisy evidence from lesion visibility. Form-only read: noisy evidence from symptom patterns. Fused read: stronger when both are informative.
3. Uncertainty: aleatoric from image degradation and ambiguity; epistemic from how atypical the configuration is. `method: "simulated"` throughout.
4. Calibration: make the model mildly overconfident, then compute conformal quantiles on a calibration split so empirical coverage lands near but not exactly on target (for example 0.89 at 0.90).
5. Attention: heatmap peaks in linked regions plus off-target mass; in the leakage archetype put most weight on `priorSurgeryFindings`.

### 6.4 Archetypes (all required; total 48 visits)
| Archetype | Count | Shows |
|---|---|---|
| `clear_flagged` | 8 | Endometrioma clearly present, low uncertainty, `refer_flagged` |
| `inadequate_scan` | 8 | First frames fail quality, re-scan fixes it; also 2 where the operator overrides, giving limited image |
| `high_epistemic` | 6 | Rare configuration; epistemic dominates; `refer_uncertain` |
| `high_aleatoric` | 6 | Ambiguous image and symptoms; aleatoric dominates; `refer_uncertain` |
| `leakage_trap` | 4 | Prior surgery text drives the fused read; masking changes the result |
| `modality_conflict` | 4 | Image looks normal but form strongly suggestive (or reverse) |
| `no_flag` | 8 | No lesions, confident; carries the rule-out disclaimer |
| `superficial_subtle` | 4 | Subtle imaging; findings `unclear` |

### 6.5 Evaluation fixtures
Computed from generated visits, not hand-written: 10-bin reliability and ECE, coverage sweep (0.5 to 0.99, step 0.05), risk-coverage, uncertainty vs error, ablation with bootstrap 95% CIs (1000 resamples), and (Stage 3) stage QWK. Keep numbers plausible (lesion AUC roughly 0.75 to 0.9 with wide CIs, ECE 0.03 to 0.08, QWK 0.6 to 0.8); if results look too good, add noise. Label `eval.json` with the disclaimer.

---

## 7. Tests

**Unit:** conformal-call monotonicity in coverage; each triage branch; limited-image blocks `no_flag`; sort; i18n completeness (every key in `en.json` exists in `hi.json`); feedback export format.

**Playwright:**
1. Full visit with network blocked: intake in Hindi, scan with a forced re-scan, result, referral summary.
2. Visit list sorts `rescan` first; filter by uncertainty type.
3. Stage 2: focus a linked form field and assert the linked region becomes active; switch modality and assert dimming; run a leakage mask.
4. Feedback: record disagreement, export, check JSON.

**Static:** `npm run lint:design` greps for banned patterns in `DESIGN.md` section 11 and `AGENTS.md`.

---

## 8. Build and deploy
`npm run data`, `npm run dev`, `npm run build`, `npm run preview`. Static hosting; also runnable from a local web server on a clinic LAN. Keep `public/data` under 40 MB.
