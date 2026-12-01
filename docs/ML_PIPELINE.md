# ML_PIPELINE.md: Phase 2 (real model on a local edge device)

Phase 1 simulates model outputs. This document specifies the real pipeline so the prototype's contracts (`ARCHITECTURE.md` sections 2 and 3) are filled without UI changes. It follows the Chanakya Fellowship proposal: image-first baseline, then fusion, then stage as a stretch goal, with evidential learning as the primary uncertainty method and an ensemble with temperature scaling as the baseline.

Results on public or synthetic data validate methods, not clinical TVUS performance. No clinical claims are made anywhere in the app or the paper until clinical TVUS data and a clinical advisor are in place.

---

## 1. Data (matches the proposal's section 8)

| Source | Use | Caveats |
|---|---|---|
| Openly available pelvic or gynecological ultrasound images | Pretraining the vision encoder; training the scan-quality module | Verify license, label schema, and whether any endometriosis-relevant labels exist; record in `docs/DATASETS.md` |
| Public laparoscopic datasets (GLENDA v1.5, ENID) | Months 1 to 2 methods testbed: calibration, evidential learning, conformal prediction, uncertainty-error validity | Laparoscopic images are not TVUS. Report as methods validation only. Verify license and annotation format before use |
| Clearly labeled synthetic clinical text/forms | Prototype the fusion code (Stage 2) | Never report synthetic performance as a result |
| Hospital partner cohort (future) | Clinical validation: TVUS + intake + laparoscopy-confirmed labels | Needs IRB, de-identification, data use agreement, clinical advisor |

Labels: per-lesion-type presence (5 labels, multi-label), side where relevant, rASRM stage for Stage 3 only. Scan-quality labels: per-frame adequacy and issue type, per required view.

Splits: by patient, never by image; train / calibration / test; freeze the test split before modeling. Calibration split is used only for temperature scaling and conformal quantiles.

Leakage controls: audit intake fields; `priorSurgeryFindings`, prior stage statements, and pathology results are excluded from the model by default. Train a form-only shortcut probe with and without these fields to quantify leakage; report both.

---

## 2. Build order (mirrors the proposal's minimum viable result)

### Stage 1: calibrated image baseline with uncertainty and triage
1. **Scan-quality module:** small classifier (or lightweight CNN) for frame adequacy and issue type, plus required-view detection if labels allow. Output feeds `FrameQuality`.
2. **Vision encoder:** pretrained ViT-S or CNN-transformer hybrid, fine-tuned on the best available task data. Keep spatial tokens for attention export.
3. **Heads:** 5-label multi-label lesion head.
4. **Uncertainty (both, compare):**
   - Baseline: small ensemble (M = 3 to 5) with temperature scaling.
   - Primary: evidential head, single pass, suited to the edge.
5. **Conformal:** split conformal per label on the calibration split; coverage levels 0.80, 0.90, 0.95.
6. **Triage logic:** the rules in `ARCHITECTURE.md` section 4, using conformal calls and uncertainty.

### Stage 2: fusion
7. **Text/form encoder:** BERT-family clinical model for free text; structured fields serialized as short text or embedded directly. English and Hindi inputs: decide between a multilingual encoder and translating Hindi to the model's language via a reviewed phrase bank; do not use unreviewed machine translation for clinical text.
8. **Fusion:** bidirectional cross-attention, compared against concatenation and late fusion. Modality dropout (p about 0.15) so image-only and form-only reads exist for the ablation toggle.
9. **Attention export** to the 16x16 grid and field links; add a gradient-based attribution as a cross-check, since raw attention is not an explanation.
10. **Leakage masking endpoint** for the counterfactual read.

### Stage 3 (stretch): ordinal rASRM stage
11. Ordinal head (CORAL or CORN), evidential or ensemble uncertainty, ordinal conformal sets (contiguous), evaluate with quadratic-weighted kappa.

---

## 3. Uncertainty methods

**Evidential (primary):** output Dirichlet or Beta parameters (evidence + 1). Epistemic from total evidence (for K classes, K / sum alpha); aleatoric from expected entropy under the distribution. Regularize to penalize evidence on wrong classes; report sensitivity to the regularization weight and training instabilities openly.

**Ensemble + temperature scaling (baseline):** total uncertainty is the entropy of the mean prediction; aleatoric is the mean of member entropies; epistemic is mutual information (total minus aleatoric). Normalize to 0..1 for the UI and also store raw values.

**Conformal:** per-label split conformal gives `present` / `absent` / `unclear`. Report empirical coverage with confidence intervals. Do not claim guarantees under distribution shift; test on a held-out dataset or site where possible.

**Decomposition claim:** show (a) epistemic rises on out-of-distribution inputs while aleatoric does not, and (b) aleatoric rises with degraded images while epistemic does not. Without both, the decomposition is a label, not a finding.

---

## 4. Training notes

- Loss: BCE for lesions (+ evidential regularizer; + ordinal loss for Stage 3). Fixed coefficients first; tune on validation.
- AdamW, cosine schedule, warmup, layer-wise LR decay, mixed precision.
- Class imbalance: reweighting or balanced sampling; report both.
- Image augmentation: small affine, gamma/intensity, speckle noise, depth crop. Laterality-safe flips only.
- Text augmentation: phrase dropout and reviewed synonym swaps; never generate new clinical claims.
- Configs in YAML; every run has an ID, seed, and git SHA.

```
ml/
  configs/  data/  models/ (quality.py vision.py text.py fusion.py heads.py uncertainty.py)
  train.py  calibrate.py  evaluate.py  export_attention.py  export_onnx.py
  serve/    (optional local service implementing the Predictor interface)
  tests/
```

---

## 5. Edge deployment (key to the proposal)

- Target: local inference with no internet, compact model, data stays on site.
- Compression plan: distillation or a smaller backbone, INT8 quantization, ONNX export. Evaluate the accuracy and calibration cost of each step, since quantization can hurt calibration.
- Budgets to validate on the real target device (not claims): model about 50 MB or less, per-frame inference about 2 s or less on a low-end CPU, usable at 4 GB RAM.
- Delivery options: ONNX Runtime Web in the browser, or a local Python service on a clinic edge device. Decide after a latency test.
- Recalibration: clinician corrections and later surgical findings (the `Feedback` export) are used to re-fit temperature and conformal quantiles on-site or centrally, with versioned model cards. Never retrain silently; log every recalibration.

---

## 6. Evaluation (maps to the proposal)

| # | Evaluation | Metrics |
|---|---|---|
| 1 | Lesion detection | F1, AUC per label, with 95% CIs |
| 2 | Calibration | ECE, reliability diagram, Brier score |
| 3 | Uncertainty validity | Does high uncertainty predict errors? Risk-coverage, AUROC of uncertainty for error detection |
| 4 | Ablations | Image-only vs form-only vs fused; cross-attention vs concatenation vs late fusion |
| 5 | Attention plausibility | Expert review if a clinical advisor is found: share of highlights judged sensible, inter-rater agreement, randomized-attention control |
| 6 | Scan quality | Adequacy classification metrics; effect of re-scan prompts on downstream uncertainty (on simulated or retrospective data) |
| 7 | Stage (stretch) | Quadratic-weighted kappa, within-one-stage accuracy |

Statistics: bootstrap by patient (1000 resamples), 95% CIs throughout, primary metrics pre-specified (ECE, coverage at 0.90, lesion AUC). The proposal's evaluation line runs QWK and ECE together; treat them as separate metrics.

---

## 7. Synthetic sanity test (do first)

Use the Phase 1 generator to produce about 2,000 synthetic visits with planted signals: lesion evidence in specific image regions, symptom patterns tied to findings, a planted leak in a fraction of intake forms, degraded frames with known issues. The pipeline passes only if:
1. Fused beats image-only and form-only on cases built to need both.
2. Attention concentrates in the planted region and field.
3. The leakage probe detects the planted leak and masking removes the dependence.
4. Epistemic rises on a held-out synthetic archetype, aleatoric rises with image degradation.
5. Conformal coverage lands within a few points of target.
6. The quality module flags planted degradations.

Synthetic numbers are never reported as results.

---

## 8. Timeline shape (rough)

Months 1 to 2: laparoscopic methods testbed (calibration, evidential, conformal) and baselines. Then: ultrasound pretraining and the scan-quality module, triage logic, Stage 2 fusion, edge compression. In parallel: find a clinical advisor and a hospital data partner, since data access is usually the bottleneck.
