# DESIGN.md: Second Read, v0.2

This is the visual and interaction spec. Where it conflicts with a default you would otherwise reach for, this file wins. Where it is silent, decide from the subject (a modest clinic, a scan in progress, a decision about referral) and not from what most dashboards look like.

---

## 1. Design intent

**Subject:** a point-of-care triage tool used during and just after a transvaginal ultrasound in a district hospital, community health centre, or small diagnostic centre.
**Audience:** a sonographer, GP, or nurse who may not be an endometriosis specialist, working in English or Hindi, on modest hardware, in a room that may be bright or dim.
**Primary job:** tell the operator whether the image is good enough, what the model saw, how far to trust it, and whether to refer.
**What it should feel like:** a well-made clinic form joined to a careful instrument. Plain, unhurried, exact. It earns trust by showing its doubt, so doubt is the most carefully designed thing on screen. It never alarms and never reassures beyond what the evidence supports.

**The memorable thing: the amber "look here" language.** Amber appears only to point at something in the case. In the scan session it outlines the part of a frame that limits the view. On the result it shows where the model looked. In Stage 2 it threads a symptom answer to the image region it relates to, and the reverse. Everything else stays quiet so amber carries meaning. Do not add a second showpiece.

**Visual references from the subject's world (use these, not generic dashboard tropes):**
- Ultrasound machines: grayscale with optional sepia/amber tints; depth scales and calipers along the image edges.
- Clinic paper: ruled, bilingual forms with labeled fields; referral slips with plain boxes.
- Mixed lighting: clinics are often bright, so the interface is light by default and only the image field is dark.
- The endometriosis awareness ribbon is yellow, which supports amber as the signal color.
- Devanagari and Latin set side by side on printed Indian forms: the two scripts share a baseline and a weight.

---

## 2. Design plan (reviewed against defaults)

Pre-build review, recorded so the reasoning is not lost:

| Axis | Chosen | Default avoided | Why |
|---|---|---|---|
| Palette | Cool blue-grey paper, slate viewer field, one amber signal | Cream + terracotta; near-black + acid accent | Amber is semantic (ultrasound tint, awareness ribbon, "look here"), not decorative |
| Type | Atkinson Hyperlegible Next for Latin, Noto Sans Devanagari for Hindi, paired by role | Inter, Roboto, system stack; serif display for "editorial" feel | Legibility for non-specialists and distinct numerals in IDs; Devanagari matched in weight and x-height so a bilingual screen reads as one voice |
| Structure | Three ruled columns, one dominant (the image) | Grid of identical rounded cards | Hierarchy follows task: image first, evidence second, verdict third |
| Chrome | Almost none; rules and spacing carry structure | Eyebrow labels, mono micro-labels, pills everywhere | Labels only where they carry information |
| Motion | Responds to hover/focus/click only; one 200 ms crossfade on case switch | Fade-up on every section | Motion should show what changed |

---

## 3. Tokens

```css
:root {
  /* Surfaces */
  --paper:        #E9EDF0;  /* app background */
  --surface:      #F7F9FA;  /* reading surfaces: note, read panel, tables */
  --viewer:       #1D262D;  /* image field */
  --viewer-raise: #2A353D;  /* viewer controls */
  --rule:         #C5CDD3;  /* 1px dividers that encode structure */
  --rule-strong:  #8E9BA6;

  /* Ink */
  --ink:          #16212A;
  --ink-muted:    #4F5E6A;  /* >= 6:1 on --surface */
  --ink-on-viewer:#E4EAEE;

  /* Signal and meaning */
  --amber:        #E3A21A;  /* look here: overlays, linked spans, pinned links */
  --amber-ink:    #7A4F00;  /* amber as text on light surfaces (>= 5.5:1) */
  --amber-wash:   #F6E3B4;  /* linked-span background on light surfaces */
  --epistemic:    #2F5D9E;  /* "model hasn't seen enough like this" */
  --aleatoric:    #94367A;  /* "case is inherently ambiguous" */
  --confident:    #2E7D5B;  /* used sparingly: within confident range, sensible */
  --alert:        #B3402F;  /* leakage warning, errors only */

  /* Shape */
  --radius-control: 2px;    /* buttons, inputs, chips */
  --radius-float:   6px;    /* tooltips and popovers only */
  /* Panels, tables, and viewer have no radius. */

  /* Space: 4 px base */
  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px; --s6: 32px; --s7: 48px;
}
```

Rules:
- No gradients. No drop shadows except a single 1px-offset shadow on floating tooltips.
- Pure black is not used. Backgrounds are tinted as above, never `#000` / `#0B0B0B`.
- Amber is never used for decoration, buttons, or links. If amber appears, it points at something in the case.
- Epistemic and aleatoric always carry a second cue besides hue: epistemic is a **solid** fill, aleatoric is a **diagonal-hatch** fill. The legend uses the same patterns.
- Interactive default color is `--ink` with an underline for links and a 1px `--ink` border for buttons. Primary action uses a filled `--ink` button with `--surface` text. There is exactly one primary button visible per view.

---

## 4. Typography

**Latin:** Atkinson Hyperlegible Next (variable). **Devanagari:** Noto Sans Devanagari at matching weights. Font stack: `"Atkinson Hyperlegible Next", "Noto Sans Devanagari", system-ui, sans-serif`. Self-host both. No third family. No monospace; use `font-variant-numeric: tabular-nums` for data.

Treat the pair as one family with two scripts. Use the same size tokens; Devanagari needs more vertical room, so apply the line-height values in the table for `:lang(hi)`.

| Role | Size | Line (en / hi) | Weight | Notes |
|---|---|---|---|---|
| Visit title | 21 | 28 / 34 | 700 | Visit ID and age |
| Section heading | 17 | 24 / 30 | 700 | Sentence case |
| Body, UI | 16 | 24 / 30 | 400 | Default, larger than typical dashboards for tablet use |
| Form label | 16 | 22 / 28 | 600 | Always above the field |
| Data, table | 15 | 20 / 26 | 400, tabular nums | |
| Small, helper | 14 | 20 / 24 | 400 | Floor is 14 px for Devanagari, 13 px for Latin |
| Triage action | 21 | 28 / 34 | 700 | The most prominent text on the result |
| Stage numeral | 28 | 28 | 700 | Roman numerals I to IV (Stage 3) |

Rules:
- No synthetic italics or bold on Devanagari; use true weights. No letter-spacing on Devanagari.
- Do not clip conjuncts and matras: test with long Hindi strings and set `overflow-wrap: anywhere` with adequate padding.
- Do not set labels in ALL CAPS or with letter-spacing.
- Do not put one emphasized word (italic, color, bold) inside a heading.
- No eyebrow text above headings.
- No middle-dot-joined meta strings. Use separate fields or commas.
- No "WORD — fragment" labels.
- No "→" or chevrons appended to button text.
- Language names are written in their own script in the switch: "English" and "हिन्दी".

---

## 5. Layout

Light by default. Only the image field is dark. Content is left-aligned throughout; nothing is centered except empty-state messages inside a panel. Structure comes from 1px rules and whitespace, not boxes.

### 5.1 App frame
```
+--------------------------------------------------------------------------+
| Second Read     Visits   Evaluation   About        [English | हिन्दी]      |
| Synthetic cases. Outputs are simulated, not from a trained model.        |
+--------------------------------------------------------------------------+
|                                  ...                                     |
+--------------------------------------------------------------------------+
| Data stays on this device. Working offline.                              |
+--------------------------------------------------------------------------+
```
- Top bar 48 px, `--surface`, 1px bottom `--rule`. Banner line beneath it: `--ink` on `--paper` with a 1px `--rule-strong` border and an information icon. Not dismissible. Not amber.
- Footer status 32 px: plain text, says whether the device is offline or online. No colored dot as the only signal.
- Language switch is a two-option segmented control, always visible, persists per device, and also appears inside the intake form header.

### 5.2 Visit list
```
+--------------------------------------------------------------------------+
| Visits today                                   [Status v] [Uncertainty v]|
|                                                [ New visit ]            |
|--------------------------------------------------------------------------|
| Visit     Age  Symptoms         Triage              Uncertainty  Feedback|
|--------------------------------------------------------------------------|
| SR-0147   34   painful periods, Re-scan             [||||//]     none    |
|                pain with sex                                             |
| SR-0102   29   ...              Refer: result uncertain                  |
+--------------------------------------------------------------------------+
```
- A real `<table>`, 52 px rows (touch friendly), 1px rules, no zebra. Selected row has a 3 px `--ink` left edge.
- Default sort: `rescan`, `refer_uncertain`, `refer_flagged`, `no_flag`.
- One primary button on the page: "New visit".

### 5.3 Visit flow
A real sequence, so numbered steps are appropriate: 1 Intake, 2 Scan, 3 Result, 4 Referral. Shown as a plain row of text steps under the visit title, current step in bold with a 2 px `--ink` underline, completed steps with a text check ("Done"), not just an icon.

### 5.4 Intake form
```
+------------------------------------------+
| New visit                  [English|हिन्दी]|
| Intake   Scan   Result   Referral        |
|                                          |
| Age                    [ 34 ]            |
| Age at first period    [ 12 ]            |
| Cycle                  (o) regular (o) irregular (o) unsure |
|                                          |
| Symptoms           none  mild  moderate  severe |
| Painful periods     o     o      o        o     |
| Pain with sex       o     o      o        o     |
| ...                                      |
| Pain score (0 to 10)   [--o----------]   |
| Anything else          [               ] |
| Previous surgery findings  [          ]  |
|   Collected for the record. Not used by the model. |
|                                          |
|                         [ Continue to scan ]|
+------------------------------------------+
```
- Single column, max width 640 px, left-aligned on the page. Labels above fields. Severity as a radio grid with the symptom per row (this is a table of choices, so a grid is correct). Radio targets at least 44 px.
- Phone support: the intake form works at any width, because community health workers may use phones.
- Required fields are marked by the word "Required" in the label, not an asterisk alone.

### 5.5 Scan session
```
+---------------------------------------------+---------------------------+
|                                             | Required views             |
|            IMAGE (dark field)               |  Uterus, side view   Done  |
|                                             |  Left ovary          Needs |
|     [amber outline on the limiting area]    |  Right ovary         Done  |
|                                             |  Posterior area      Needs |
|  Frame 3 of 6   [ frames strip ]            |                            |
|                                             | This frame                 |
|  Left ovary is not clearly visible.         |  Shadowing limits the view.|
|                                             |                            |
|                                             | [ Re-scan this view ]      |
|                                             |   Accept this view anyway  |
+---------------------------------------------+---------------------------+
```
- Image field about 60% width, dark `--viewer`. Right column on `--surface`.
- Frame strip: thumbnails with a text label each ("Adequate" or the issue), not just a colored border.
- The primary button changes with state: "Re-scan this view" when a view is inadequate; "Continue to result" when all required views are met. "Accept this view anyway" is a text-style secondary action and, if used, shows a one-line consequence: "The result will be marked as limited image."
- Re-scan is simulated: the frame swaps to the better alternative with a 200 ms crossfade.

### 5.6 Result
Stage 1 (two columns at 1280 px and up):
```
+-----------------------------------+-----------------------------------+
| SR-0147, 34   Intake Scan Result Referral                              |
+-----------------------------------+-----------------------------------+
|                                   | Triage                            |
|        IMAGE VIEWER               |  Refer: result uncertain          |
|        (dark field)               |  The model has seen few cases     |
|                                   |  like this. Ask for an expert read|
|   [ off | lesions | attention ]   |                                   |
|   [ frame strip ]                 | Uncertainty [solid|hatched]       |
|   image-quality sentence          | Findings (5 rows)                 |
|                                   | [ Referral summary ]  Feedback    |
+-----------------------------------+-----------------------------------+
        ~54%                                      ~46%
```
Stage 2 adds a middle column (viewer 46%, intake summary and linked fields 30%, read panel 24%; read panel minimum 340 px). The modality toggle (image only / form only / fused) sits at the top of the read panel.

- The triage sentence is the first and largest text in the read panel. Triage action uses the weight and size from the type table, not color.
- Columns scroll independently; the viewer never scrolls.

### 5.7 Referral summary
A4 portrait, print stylesheet, white background, black text. English and Hindi blocks side by side at 1024 px and above on screen; switchable below. Sections: visit and patient basics, symptoms, findings with calls, uncertainty summary, triage action with reason, image-quality note, one or two representative frames, date, disclaimer, and "Data stays on this device." Buttons: "Print or save as PDF" (primary), "Back to result".

### 5.8 Evaluation
Single scrolling page, two-column grid for charts at 1280 px and up. Each chart: title stating the question, the chart, one sentence on how to read it. Header repeats: "Simulated results. These validate methods, not clinical ultrasound performance." Ablation as a plain table with 95% CIs. No cards.

### 5.9 Responsive
| Width | Behavior |
|---|---|
| 1280 and up | Layouts above |
| 1024 to 1279 | Result is two columns in both stages; Stage 2 intake summary becomes a tab in the right column |
| 768 to 1023 | Scan and result stack: image on top (55 vh), panels as tabs beneath |
| Under 768 | Visit list and intake form fully usable. Scan and result show: "Scanning and results need a screen at least 768 px wide." |

---

## 6. Components

### 6.1 Image viewer
- Dark `--viewer` field; image centered with depth ruler ticks down the left edge and a faint scale in the corner, in `--ink-on-viewer` at 60%.
- Overlay modes: Off, Lesions, Attention, Both. Segmented control in `--viewer-raise`.
- Lesion outlines: 1.5 px `--ink-on-viewer` stroke, labeled in place with the finding name ("Endometrioma, left ovary"). Label sits on a `--viewer-raise` plate for legibility.
- Attention: amber at 0 to 55% alpha as a soft heatmap, no rainbow colormaps.
- Linked region (hover/pin from an intake field, Stage 2): 2 px `--amber` stroke plus the heatmap intensifies inside; the rest of the overlay drops to 25%.
- Tools: zoom, pan, brightness, contrast, invert, reset. Icon buttons have tooltips and visible focus rings (2 px `--amber` ring on dark, 2 px `--ink` on light).
- Quality problem area (scan session): outlined in 2 px `--amber` with the one-sentence cause beside it.
- Image-quality line below the image: one sentence of cause, not a score. Example: "Shadowing behind the posterior cervix limits the view."

### 6.2 Intake summary and linked fields (Stage 2)
- Shows the intake as a definition list: label left (muted), value right. Symptoms as severity words, not icons.
- Fields the model used heavily are linkable. A linked field has an `--amber-wash` background and a 1px `--amber-ink` bottom border. Hover or focus lights the linked image regions (2 px `--amber` stroke, heatmap intensifies, the rest of the overlay drops to 25%). Hovering a region lights its fields. Click pins; Escape clears hover.
- Free-text notes render with linked spans at 16/26 and max 68ch.
- Leakage-flagged fields: dotted `--alert` underline and a text marker "possible leak" on focus.
- Fields are focusable (`tabindex=0`) with `aria-describedby` pointing to the linked region label.

### 6.3 Stage strip (Stage 3, flagged "Experimental")
- Four columns labeled I, II, III, IV (this is a real ordinal sequence, so numerals are appropriate).
- Column height encodes probability; bars are `--ink` at 85%.
- Prediction set: a bracket drawn under the contiguous stages, with the sentence below: "At 90% coverage, the stage is in II to III."
- The coverage control is a three-step slider (80 / 90 / 95). Changing it animates the bracket width over 160 ms.
- If the set spans three or more stages, the sentence adds: "The set is wide. Treat the stage as unresolved."

### 6.4 Uncertainty split bar
The most important component. Spec:
- A single horizontal bar, 0 to 1 on the scale, divided into two segments: epistemic (solid `--epistemic`) then aleatoric (hatched `--aleatoric`). Total length is total uncertainty.
- A vertical tick marks the defer threshold; label it "defer threshold" in 13 px text on first use.
- Directly beneath: two lines, each with swatch, name, value, and a plain meaning: "Model coverage gap 0.31. Few similar cases in training." and "Case ambiguity 0.12. Evidence is mostly clear."
- Do not use gauges, speedometers, traffic lights, or percentage circles.
- Compact version (visit list): same bar, 96 × 10 px, no text, tooltip with values. In Hindi mode the tooltip text is translated.

### 6.5 Findings list
Five rows (ovarian endometrioma, deep infiltrating, superficial peritoneal, bowel, bladder). Each row: name, probability as a number with a short interval ("0.82, 0.71 to 0.90"), and a call in words: "present", "absent", or "unclear". Rows for "unclear" get a 1px dashed bottom rule instead of solid. No icons, no progress bars.

### 6.6 Triage action
The first text in the read panel. Four actions, each a sentence in plain words:
- Re-scan: "Re-scan. The image is not good enough to read."
- Refer, findings flagged: "Refer to a gynecologist. Findings need specialist review."
- Refer, result uncertain: "Refer for an expert read. The result is uncertain."
- No flag: "No lesion flagged. This does not rule out endometriosis."

Under it, one reason sentence chosen by dominant uncertainty (see `ARCHITECTURE.md` section 4). A "Why this action" disclosure shows the rule that fired. Actions differ by wording and weight, not by traffic-light color. No icons in color circles, no alarm styling.

### 6.7 Leakage check (Stage 2)
Triggered from a selected field or phrase. Shows the read before and after masking side by side, with the change in words: "Masking 'previous surgery findings' changes the result from Refer, findings flagged to Refer for an expert read. The model relies on this answer." Uses `--alert` only when the triage action changes.

### 6.8 Feedback control
Two plain buttons on the result: "I agree with this action" and "I do not agree". "I do not agree" opens a short form: the action you would choose (four options) and an optional reason. A separate later entry, "Add surgical finding", records date, findings per label, and stage if known. Confirmations repeat the action's words: "Saved. Counted for recalibration." A counter on About shows how many outcomes are waiting.

### 6.9 Scan quality prompt
Each frame shows one sentence naming the problem and the part of the image it affects ("Shadowing behind the cervix limits the view."), with the affected area outlined in amber on the image. The sentence is a design element, not a tooltip. The required-views list uses words ("Done", "Needs another look"), not just colored ticks.

### 6.10 Language switch
Segmented control "English | हिन्दी". Switching is instant and does not reset the form or the scroll position. All strings, including triage sentences and referral summary text, come from the dictionaries. Hindi strings carry `TODO(clinical-review)` until approved by a native-speaking clinician. Numbers use Western digits in both languages unless the clinic prefers otherwise (make it a setting).

### 6.11 Charts (evaluation)
- Reliability diagram: diagonal reference in `--rule-strong`, observed line in `--ink`, gap between the two shaded in `--rule` (amber is reserved for "look here" in cases). ECE value printed in the chart title area.
- Coverage vs target: target diagonal dashed, empirical solid.
- Risk-coverage: x is fraction of cases deferred (highest uncertainty first), y is error rate on the remainder.
- Uncertainty vs inter-reader disagreement: scatter, one marker per case, hollow circles, regression line with band.
- Axis labels in words with units. Direct labels on lines instead of legends where there are two or fewer series.
- Build with D3 or hand-rolled SVG. Do not use default chart-library palettes or rounded bar styles.

---

## 7. States

| State | Behavior |
|---|---|
| Loading | Fixtures are local. Show nothing for the first 150 ms; after that a plain "Loading visit" line. No skeleton shimmer. |
| Empty visit list (filters) | "No visits match these filters." Name the active filters. Button: "Clear filters". |
| Visit not found | "SR-0999 is not in this dataset." Button: "Back to visits". |
| Data failed to load | "Could not load visit data. Run `npm run data` and reload." |
| Offline | Normal. Footer says "Working offline." Nothing is disabled. |
| Image inadequate | The Re-scan state in 5.5; on the result, a "Limited image" line under the image if the operator overrode. |
| Result is uncertain | The triage sentence leads; findings still visible; unclear rows get a dashed rule. |
| Storage unavailable | "This browser cannot save data on this device. Visits will be lost when you close the page." |
| Reduced motion | Disable crossfades and bracket animation; changes are instant. |

Error messages say what happened and what to do. They never apologize.

---

## 8. Motion

- Only responses to user action. Hover/focus transitions 120 ms. Re-scan frame swap and case switch: 200 ms crossfade. Coverage bracket (Stage 3): 160 ms.
- No entrance animations on load. No staggered reveals. No hover lift on rows or panels. No pulsing, flashing, or alarm motion on triage actions.
- Respect `prefers-reduced-motion: reduce` by removing all of the above.

---

## 9. Accessibility floor

- WCAG 2.2 AA contrast for all text; verify `--amber-ink` and `--ink-muted` on both `--surface` and `--paper`.
- Visible focus on every interactive element. Never `outline: none` without a replacement.
- Everything the mouse can do, the keyboard can do (including linking spans to regions via focus).
- Do not rely on color alone: uncertainty types differ by fill pattern, findings by words, leakage by text marker.
- Image has a text alternative describing what the overlay shows ("Left ovary, 4.2 cm cyst with ground-glass echoes").
- Touch targets at least 44 px in the intake form, scan session, and result; 32 px minimum for dense table controls.
- Language: set `lang` on the root and on any inline switch of language so screen readers and hyphenation behave. Test Devanagari at 200% zoom.

---

## 10. Copy and voice

- Write for a nurse or GP, not a specialist. Plain, specific, sentence case. Verbs for actions: "Re-scan this view", "Add surgical finding", "Print or save as PDF".
- Say "refer", "re-scan", "result is uncertain", "image is not good enough". Do not use "inference", "logits", "OOD", "aleatoric", or "epistemic" in operator-facing screens. Those terms live in the evaluation view and About, with a plain definition next to each.
- Never write a verdict the model cannot support. "No lesion flagged" is allowed; "negative", "clear", "healthy", "ruled out" are not.
- One action keeps one name everywhere.
- Numbers are realistic and untidy (0.82, 0.37), with intervals where shown. No 100% or 99%.
- No marketing language, welcome messages, exclamation marks, or emoji.
- Hindi is written by a Hindi speaker, not machine-translated word for word; short sentences, common clinical terms as used in clinics. Flag every string for review.
- Full banned-word list is in `AGENTS.md`.

---

## 11. Visual QA checklist (run before calling any screen done)

1. Squint test: on the result, is the triage sentence the first thing read, with the image the heaviest block and amber the only vivid color?
2. Could this screen be mistaken for a generic SaaS dashboard? If yes, find what is generic and change it.
3. Count border radii in use. More than two values means something drifted.
4. Count font families: Atkinson plus Noto Sans Devanagari only.
5. Search the code for `#000`, `#0b0b0b`, `#111`, `linear-gradient`, `box-shadow`, `text-transform: uppercase`, `letter-spacing`, `→`. Each hit needs a justification.
6. Switch to Hindi on every screen. Check clipping, line height, wrapping, and that nothing is left in English.
7. Run the full visit flow with the network off.
8. Desaturate a screenshot: are the two uncertainty types, the triage actions, and the quality states still distinguishable?
9. Use reduced motion; confirm nothing moves.
10. Check at 1024, 1280, 1440, and 1920 px, and the intake form at 390 px.
