# AGENTS.md

Rules for any AI coding agent working in this repo (Claude Code, Cursor, Codex, etc.). Read this file first, every session. If your tool supports it, copy this file to `CLAUDE.md` as well.

## What this is
A research prototype of an offline, bilingual (English/Hindi) triage decision-support tool for early endometriosis detection in low-resource clinics: a symptom intake form, a scan session with quality feedback, a result with calibrated uncertainty and a plain referral action, and a printable referral summary. It is built in stages: Stage 1 image-only baseline with uncertainty and triage (build first), Stage 2 fusion with the intake form, Stage 3 rASRM stage (stretch, flagged). Full spec in `docs/`: `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`. Real-model plan in `docs/ML_PIPELINE.md`.

## Order of authority
1. The user's current instruction.
2. `docs/PRD.md` (what to build), `docs/DESIGN.md` (how it looks and behaves), `docs/ARCHITECTURE.md` (how it is built).
3. This file.
If two documents conflict, stop and ask. Do not silently pick one.

## Hard rules (safety and honesty)
- All cases, images, notes, and metrics are synthetic. Model outputs are simulated. The persistent banner defined in `DESIGN.md` must be present on every route. Never remove or hide it.
- Never write copy that implies diagnosis, clinical validation, or regulatory clearance. Results on public or synthetic data validate methods, not clinical TVUS performance.
- A `no_flag` result must always carry the sentence that it does not rule out endometriosis. Never use "negative", "clear", "healthy", or "ruled out".
- Hindi strings are written from a reviewed phrase bank only. Do not machine-translate new clinical sentences; add `TODO(clinical-review)` to every new Hindi string.
- Never include real patient data, real names, or real images. If asked to, refuse and explain.
- No analytics, trackers, or third-party network calls at runtime. Everything works offline. Fonts are self-hosted. Patient data stays in local storage on the device.
- Do not invent citations, datasets, or statistics. If the UI needs a reference, leave a clearly marked TODO.

## Working method
1. Before writing UI code for a new screen, write a short design plan (palette use, type roles, layout sketch in ASCII) and check it against the "Banned defaults" list below. State what you changed if the first draft hit a default.
2. Build in small steps. After each step run: typecheck, lint, unit tests, and the design lint (`npm run lint:design`).
3. If your environment can take screenshots, take one at 1440 px wide after each screen and critique it against `DESIGN.md` section 11 before moving on. Remove one thing that does not earn its place.
4. Prefer deleting code and decoration over adding it.
5. Do not add dependencies without saying why. Prefer none for the viewer and charts.
6. Commit in logical steps with plain-language messages.

## Code standards
- TypeScript strict. No `any` without a comment explaining why.
- Types live in `src/data/types.ts` and are the contract; do not redefine them in components.
- All data access through `DataSource` in `src/data/adapter.ts`.
- Business logic (conformal sets, action rules, sorting) lives in `src/data/rules.ts` with unit tests. Components do not compute it.
- Use CSS variables from `src/styles/tokens.css`. No hard-coded colors, sizes, or fonts in components.
- Semantic HTML first: `<table>` for tables, `<button>` for actions, `<dl>` for label/value pairs, headings in order. ARIA only to fill real gaps.
- Every interactive element is keyboard operable and has a visible focus style.
- Respect `prefers-reduced-motion`.
- Components are small and named for what they are in the clinician's vocabulary (`StageStrip`, `UncertaintySplitBar`, `NoteSpan`), not for what they look like (`Card`, `Pill`, `Widget`).

## Banned defaults: these mark a generated-looking interface

Visual
- Inter, Roboto, Poppins, Space Grotesk, or the system font stack as the design font. Use Atkinson Hyperlegible Next (Latin) with Noto Sans Devanagari (Hindi).
- Cream background with terracotta/clay accent. Near-black background with one neon, acid-green, or vermilion accent. Purple-to-blue gradients. Any gradient wash used as decoration. Glassmorphism, blurred backdrops, glows.
- Content chopped into identical rounded cards with the same soft shadow. One border-radius on everything. Cards inside cards.
- Rounded pill badges used for everything. Colored circle tiles holding an icon above a heading. Icon-in-a-square feature grids.
- A hero section, a big number with a small label and gradient accent, "stats strips", testimonials, logo walls. This is a tool, not a landing page; the first screen is the visit list.
- Alarm styling for triage: red/amber/green traffic lights, flashing, shaking, or sirens. Actions differ by wording and weight.
- Rainbow or default chart-library palettes, rounded bars, 3D, donut charts for non-parts-of-a-whole, gauges and speedometers for uncertainty.
- Tinted near-black used as "black" (`#0B0B0B`, `#111`). Use the tokens.
- A monospace face for small labels or numbers. Use tabular figures in Atkinson instead.

Typography and chrome
- ALL-CAPS tracked eyebrow labels above headings. Letter-spaced uppercase anywhere.
- One word of a headline in italic, bold, or accent color.
- Meta strings joined with middle dots (`A · B · C`). Labels written as `WORD — fragment`.
- Arrows (`→`) or chevrons appended to button or link text.
- Numbered markers (01, 02, 03) on things that are not a real sequence. (The four visit steps and stages I to IV are real sequences; findings and symptoms are not.)
- Decorative dividers, section numbering, or "badges" that restate what the content already says.

Motion
- Fade-and-slide-up entrances on sections. Staggered reveals. Hover lift on cards or rows. Shimmer skeletons. Parallax. Anything that moves without the user doing something.

Copy
- Words: seamless, powerful, effortless, unlock, elevate, supercharge, leverage, revolutionize, cutting-edge, state-of-the-art, AI-powered, intelligent, insights, journey, empower.
- Welcome messages ("Welcome back, Dr. ..."), exclamation marks, emoji, rhetorical questions in UI text.
- Specialist jargon on operator-facing screens (aleatoric, epistemic, logits, OOD). Say "image is ambiguous" and "model has seen few cases like this".
- Lorem ipsum, "John Doe", "Acme", "Jane Smith", placeholder avatars.
- Tidy-perfect data: 100%, 99%, round numbers everywhere, identical values across rows. Use realistic, slightly messy values and show intervals.
- Apologetic or cute errors ("Oops!", "Something went wrong"). Say what happened and what to do.
- Button labels like "Submit", "OK", "Get started", "Learn more". Name the action: "Mask and re-read", "Export CSV", "Clear filters".

## What good looks like here
- The ultrasound is the heaviest block on the scan and result screens; the triage sentence is the first thing read. Amber ("look here") is the only vivid color.
- Structure comes from alignment, spacing, and a few 1px rules that separate real regions. Not from boxes.
- Uncertainty is the best-designed element: the two types are distinguishable without color, explained in plain words, and tied to a referral action.
- Bilingual parity: every screen works in English and Hindi, with no clipped Devanagari.
- Text says exactly what will happen or what is true. Sentence case. Active voice. One name per action.
- Dense where it helps (visit list, findings), roomy where a non-specialist needs to read and tap (intake form, scan session), quiet everywhere else.

## Definition of done for any task
- Typecheck, lint, unit tests, `lint:design` pass.
- The screen works by keyboard alone.
- The synthetic-data banner is present and the flow works with the network off.
- English and Hindi both render with no missing keys.
- No item from "Banned defaults" appears, or its presence is justified in the PR/commit message.
- A short note in the final message: what changed, what you were unsure about, what you would do next.

## When unsure
Ask one specific question. Do not guess clinical terminology, thresholds, or wording; flag it with `TODO(clinical-review)` and move on.
