import type { Finding, RequiredView } from "./types";

export const config = {
  features: {
    fusion: true,  // Stage 2 flag
    stage: true,   // Stage 3 flag
  },
  thresholds: {
    deferThreshold: 0.65,
    attentionLinkMinWeight: 0.15,
    defaultCoverage: 0.9 as 0.8 | 0.9 | 0.95,
  },
  // TODO(clinical-review): Confirm required TVUS views with clinical advisor.
  requiredViews: [
    { id: "uterus_sagittal", labelKey: "view.uterus_sagittal" },
    { id: "left_ovary", labelKey: "view.left_ovary" },
    { id: "right_ovary", labelKey: "view.right_ovary" },
    { id: "posterior_compartment", labelKey: "view.posterior_compartment" },
  ] satisfies RequiredView[],
  findings: [
    "ovarian_endometrioma",
    "deep_infiltrating",
    "superficial_peritoneal",
    "bowel",
    "bladder",
  ] satisfies Finding[],
} as const;
