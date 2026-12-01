# BUILD_PROMPTS.md

Paste these into your coding agent one at a time, in order. Each ends with acceptance checks. Put the pack in the repo first: `AGENTS.md` at the root (copy to `CLAUDE.md` too), everything else in `docs/`.

The order follows the proposal: Stage 1 (image baseline, quality, uncertainty, triage) first, Stage 2 (fusion) second, Stage 3 (stage prediction) last behind a flag.

Tips:
- When output looks generic, name the banned default you see and ask for that to be fixed. "Make it better" does not work.
- Ask for 1440 px and 1024 px screenshots after steps 4 to 9 if your tool can take them, and check Hindi mode each time.
- Keep one conversation per step if context gets long; each prompt re-reads the docs.

---

## Step 0: Orientation (no code)
```
Read AGENTS.md, docs/PRD.md, docs/DESIGN.md, and docs/ARCHITECTURE.md fully.
Reply with:
1. A 5-sentence summary of the product in your own words.
2. Your build plan as short steps, following the Stage 1, 2, 3 order.
3. Anything in the docs that conflicts, is ambiguous, or looks wrong.
4. Your design plan for the scan session and result screens: palette roles, type roles for English and Hindi, an ASCII wireframe, and which banned defaults you were tempted by and how you avoided them.
Do not write code yet.
```
Accept when: it mentions offline, Hindi, the scan-quality loop, `no_flag` not meaning ruled out, and amber meaning "look here".

## Step 1: Scaffold, tokens, shell, i18n, offline
```
Scaffold per ARCHITECTURE.md section 1: Vite, React 18, TypeScript strict, React Router, Zustand, idb, vite-plugin-pwa, Vitest, Playwright. No UI libraries.
Implement tokens.css from DESIGN.md section 3 and base.css with Atkinson Hyperlegible Next and Noto Sans Devanagari self-hosted, the type scale from section 4 including the Hindi line heights, focus styles, and reduced motion.
Build the app shell (DESIGN 5.1): top bar, English/हिन्दी switch, the persistent synthetic-data banner, footer status line (offline/online and "Data stays on this device").
Create the i18n layer (en.json, hi.json, t()) and a test that fails if any key in en.json is missing from hi.json.
Add routes from ARCHITECTURE section 1 with placeholders. Add `lint:design`.
```
Accept when: banner on every route; language switch persists and does not reset the page; app installs and loads with the network off; zero lint hits.

## Step 2: Types and synthetic data generator
```
Create src/data/types.ts exactly from ARCHITECTURE.md section 2.
Write scripts/generate_data.py per section 6: deterministic, stylized synthetic frames with quality degradations and re-scan alternatives, intake forms in English and Hindi from a phrase bank (flag every Hindi string TODO(clinical-review)), simulated model reads with the specified calibration imperfection, all eight archetypes, 48 visits, and eval.json computed from the generated data.
Add `npm run data`, a schema validation script, and a printed summary: counts per archetype, triage distribution, ECE, empirical coverage at 0.8/0.9/0.95, and (Stage 2) ablation AUCs.
```
Accept when: numbers are plausible (ECE 0.03 to 0.08, coverage near but not exactly target); open three images to confirm they look stylized and schematic; every Hindi string is flagged.

## Step 3: Data layer, rules, local store
```
Implement adapter.ts (staticSource), predictor.ts (simulatedPredictor), db.ts (IndexedDB LocalStore), rules.ts and config.ts per ARCHITECTURE sections 3 to 5.
Unit-test: per-label conformal call monotonicity in coverage, every triage branch, limited-image blocking no_flag, sort order, feedback export format, and delete-all.
No UI in this step.
```
Accept when: tests pass and each triage rule has a test.

## Step 4: Visit list and intake form
```
Build the visit list (PRD FR-1, DESIGN 5.2) and the intake form (FR-2, DESIGN 5.4) in English and Hindi.
Visit list: real table, 52 px rows, default triage sort, filters, "New visit" as the single primary button.
Intake: single column, max 640 px, severity radio grid with 44 px targets, the previous-surgery-findings field with its explanation, persisted to IndexedDB. It must be fully usable at 390 px wide.
```
Accept when: works by keyboard; Hindi has no clipping; intake survives a page reload offline.

## Step 5: Scan session (the closed loop)
```
Build the scan session per PRD FR-3 and DESIGN 5.5 and 6.9.
Dark image field, frame strip with text labels, required-views checklist from config.ts, one-sentence quality cause with the affected area outlined in amber, "Re-scan this view" swapping in the better frame with a 200 ms crossfade, and "Accept this view anyway" that marks the visit as limited image and states the consequence.
Primary button changes with state: Re-scan or Continue to result.
```
Accept when: an `inadequate_scan` visit forces at least one re-scan; override gives limited image and blocks `no_flag` later; no color-only status.

## Step 6: Image viewer and result (Stage 1)
```
Build the hand-rolled image viewer (DESIGN 6.1) and the result screen (PRD FR-4, DESIGN 5.6, 6.4 to 6.6).
Triage sentence first and largest, UncertaintySplitBar (solid epistemic, hatched aleatoric, defer tick) with two plain-language lines, findings list with probability, interval, and conformal call, "Why this action" disclosure. Overlay modes off, lesions, attention. Coverage control 80/90/95.
Use operator-facing wording only; technical terms only in evaluation and About.
```
Accept when: the epistemic and aleatoric archetypes read clearly differently; `no_flag` shows the "does not rule out" sentence; works in Hindi; desaturated screenshot still distinguishes everything.

## Step 7: Referral summary and feedback
```
Build the referral summary (FR-6, DESIGN 5.7) with a print stylesheet, English and Hindi, and the feedback controls (FR-7, DESIGN 6.8): agree/do not agree with corrected action, surgical finding entry, counter of outcomes awaiting recalibration, export JSON and CSV, delete all local data.
```
Accept when: print preview is a clean A4 page; export has visitId, at, agrees, correctedTriage, reason, surgicalFinding; Playwright flow 1 (offline, Hindi, forced re-scan) passes.

## Step 8: Evaluation view and About
```
Build the evaluation route (FR-8, DESIGN 5.8 and 6.11) with D3 into React SVG: reliability with ECE, coverage vs target, risk-coverage, uncertainty vs error. Each chart has a question-style title and a one-line how-to-read. Show the "validates methods, not clinical TVUS performance" header.
Build About: what is simulated and how, intended use (research prototype, not for clinical use), thresholds from config.ts, data-stays-on-device statement, known limitations including selection bias and that public laparoscopic data is a methods testbed.
```

## Step 9: Self-critique pass (Stage 1 complete; do not skip)
```
Run DESIGN.md section 11 on every screen at 1024, 1280, 1440, and 1920 px, in English and Hindi. For each screen list what still looks generic, what does not earn its place, and one thing to remove; then make those changes. Report every banned-pattern hit from AGENTS.md with a fix or a justification.
```

## Step 10: Stage 2 fusion (flag: features.fusion)
```
Add Stage 2 per PRD FR-9: modality toggle (image / form / fused) with dimming, linked highlights between intake fields and image regions per DESIGN 6.2 and ARCHITECTURE section 4 (attention linking), leakage check per DESIGN 6.7, and the ablation table in the evaluation view.
Extend the result layout to the three-column version at 1280 px and the tabbed version at 1024 to 1279 px.
```
Accept when: fused differs meaningfully from unimodal on `modality_conflict` visits; masking changes the result on `leakage_trap` visits; keyboard linking works.

## Step 11: Stage 3 stage prediction (flag: features.stage)
```
Add the Experimental stage strip per PRD FR-10 and DESIGN 6.3 with an ordinal conformal set and the coverage sentence; add stage QWK to evaluation.
```

## Step 12: Accessibility, performance, docs
```
Audit keyboard order, contrast of every token pair, reduced motion, Devanagari at 200% zoom, touch targets. Measure load and case-switch times on a throttled CPU and report them (do not claim targets you did not measure).
Write README.md: install, `npm run data`, dev/build/test, offline install, and a 5-minute demo script: new visit in Hindi, forced re-scan, uncertain result, referral summary, feedback, evaluation, then (Stage 2) hover a form answer and run the leakage check.
```

---

## Later prompts

**Swap in a real model:**
```
Implement a Predictor backed by [ONNX Runtime Web | a local Python service] per ARCHITECTURE section 3. Do not change components. Add a "Model source" line on About that states which predictor is active, the model version, and whether the data is synthetic.
```

**When it looks generic:**
```
This screen reads as a generic dashboard. List every element that comes from the banned defaults in AGENTS.md and everything that exists only as decoration. Remove or redesign them using DESIGN.md as the source of truth. Do not add decoration to compensate.
```

**Clinician feedback round:**
```
Here is feedback from a clinician: [paste]. Map each point to a PRD requirement or propose a new one. Do not change code until I approve the mapping.
```

**Hindi review round:**
```
Export every Hindi string flagged TODO(clinical-review) with its English source and the screen it appears on, as a CSV for a native-speaking clinician to correct. Then import the corrected CSV back into hi.json and remove the flags only for approved rows.
```
