# Second Read (v0.2)

An offline, bilingual (English and Hindi) research prototype of an uncertainty-aware triage decision-support tool for early endometriosis detection in low-resource clinics.

> **Research prototype:** All 48 visits, 640×480 schematic ultrasound sectors, intake notes, and model outputs are synthetic and simulated. Results validate methods, not clinical transvaginal ultrasound (TVUS) performance. A `no_flag` result does not rule out endometriosis.

## Setup

### Prerequisites
- Node.js 20+ and npm
- Python 3.10+ with packages from `scripts/requirements.txt` (`numpy`, `Pillow`, `scipy`)

### Install and generate synthetic data
```bash
npm install
pip install -r scripts/requirements.txt
npm run data
```
`npm run data` deterministically generates `public/data/` (48 visits across 8 archetypes, stylized TVUS frames, and `eval.json`) and validates the output against the schema.

## Development and checks
```bash
npm run dev          # Start local dev server
npm run typecheck    # TypeScript strict check
npm run lint         # ESLint
npm run lint:design  # Check for banned UI/copy patterns
npm test             # Vitest unit & i18n parity tests
npm run build        # Production build (with PWA service worker)
npm run preview      # Serve production build locally
npm run test:e2e     # Playwright end-to-end smoke tests (requires built app)
```

## Offline installation
1. Run `npm run build` and `npm run preview` (or serve `dist/` over HTTPS or `localhost`).
2. Open the app in Chrome/Edge and use the browser's **Install app** prompt.
3. `vite-plugin-pwa` precaches the app shell, self-hosted fonts (`Atkinson Hyperlegible Next` and `Noto Sans Devanagari`), and `/data`. All visit edits and clinician feedback stay in browser IndexedDB with zero runtime network calls.

## 5-minute demo script
1. **Visit list & Hindi switch (`/`):** Switch to **हिन्दी** in the top bar. Notice visits sort by attention needed (`फिर से स्कैन करें` first). Click **नया विज़िट**.
2. **Intake form (`/visit/new/intake`):** Enter age `32`, select symptom severities, note the `पिछली सर्जरी के निष्कर्ष` field (`Collected for the record. Not used by the model.`), and click **स्कैन पर आगे बढ़ें**.
3. **Forced re-scan (`/visit/:id/scan`):** Observe the amber outline on the limiting region and the one-sentence cause. Click **इस दृश्य को फिर से स्कैन करें** to swap in the better frame with a 200 ms crossfade, then click **परिणाम पर आगे बढ़ें**.
4. **Result & uncertainty (`/visit/:id/result`):** Read the triage action first, inspect the `UncertaintySplitBar` (solid model coverage gap vs. hatched case ambiguity), and toggle coverage (`80%`, `90%`, `95%`) to watch conformal calls and Stage 3 (`Experimental`) bracket width update.
5. **Referral summary (`/visit/:id/referral`):** Click **रेफ़रल सारांश** to view the side-by-side English and Hindi A4 print layout.
6. **Feedback (`/visit/:id/result`):** Record a disagreement (`I do not agree`), save a correction, and click **Export JSON** to inspect the recalibration export.
7. **Evaluation (`/evaluation`):** Inspect the reliability diagram (ECE), coverage vs. target, risk-coverage, uncertainty vs. error, and the Stage 2 modality ablation table.
8. **Stage 2 fusion & leakage check (`/visit/:id/result`):** Switch between `Image only`, `Form only`, and `Fused` to observe 40% dimming of unused inputs. Hover or focus a linked intake answer to highlight the linked image region in amber, and run **Mask and re-read** on a `leakage_trap` visit.
