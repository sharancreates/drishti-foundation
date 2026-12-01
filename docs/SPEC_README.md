# Second Read: prototype spec pack (v0.2)

Everything needed to vibe code a prototype of the system in the Chanakya Fellowship proposal: *Uncertainty-Aware AI Triage for Early Endometriosis Detection, a FemTech decision-support system for low-resource clinics*.

## What the prototype is
An offline, bilingual (English/Hindi) web app for a point-of-care operator: a symptom intake form, a scan session that tells the operator to re-acquire inadequate views, a result with calibrated uncertainty and a plain referral action, and a printable referral summary. Clinician corrections and later surgical findings are captured for recalibration.

It is built in the proposal's order: Stage 1 image baseline with uncertainty and triage (build first), Stage 2 fusion with the intake form, Stage 3 rASRM stage as a flagged stretch.

Phase 1 runs on synthetic visits with simulated model outputs, labeled as such on every screen. Phase 2 puts a real model behind the same interfaces on a local edge device.

## Files
| File | Use it for |
|---|---|
| `PRD.md` | What to build, for whom, in what priority, how you know it is done |
| `DESIGN.md` | Visual system, tokens, layouts for each screen, components, states, Hindi typography, voice |
| `ARCHITECTURE.md` | Stack (PWA, IndexedDB, i18n), data schemas, interfaces, triage rules, synthetic data generator, tests |
| `AGENTS.md` | Rules for the coding agent including banned "AI-generated look" defaults. Copy to `CLAUDE.md` too |
| `BUILD_PROMPTS.md` | Sequenced prompts with acceptance checks, plus prompts for later rounds |
| `ML_PIPELINE.md` | Phase 2: datasets, quality module, evidential and ensemble uncertainty, conformal, edge compression, evaluation |

## How to use
1. Create a repo. Put `AGENTS.md` (and a copy named `CLAUDE.md`) at the root, the other files in `docs/`.
2. Open your coding agent in the repo.
3. Paste the prompts from `BUILD_PROMPTS.md` one at a time starting at Step 0, checking acceptance before moving on.
4. Run Step 9 (self-critique) before showing anyone.

## Design decisions
- **Amber means "look here"**: the frame area that limits the view, where the model looked, and (Stage 2) the link between a symptom answer and an image region. Nothing else is amber.
- **Light interface, dark image field**: clinics are often bright.
- **One script-aware type system**: Atkinson Hyperlegible Next plus Noto Sans Devanagari, with Hindi line heights set separately.
- **Uncertainty as a split bar** (solid = model has seen few cases like this, hatched = image or case is ambiguous), always tied to a referral action in plain words.
- **No alarm styling**: triage actions differ by wording and weight, not traffic-light colors. "No flag" always says it does not rule out endometriosis.
- **Stylized synthetic images**: schematic by design, not an attempt to pass as real scans.

## Things to settle with your team
- Final product name (placeholder).
- Required-views list, quality thresholds, and triage wording with the clinical advisor (`TODO(clinical-review)`).
- Hindi strings reviewed by a native-speaking clinician.
- Whether GLENDA v1.5 and ENID licenses and labels fit the methods testbed (verify; they are laparoscopic, not TVUS).
- The proposal's evaluation line merges quadratic-weighted kappa and ECE in one phrase, and its section numbering skips 7. Worth fixing before submission.
- Hospital partner, IRB path, and an edge-device latency test before choosing ONNX-in-browser versus a local service.
