export type Lang = "en" | "hi";
export type Finding =
  | "ovarian_endometrioma"
  | "deep_infiltrating"
  | "superficial_peritoneal"
  | "bowel"
  | "bladder";
export type Stage = 1 | 2 | 3 | 4; // Stage 3 feature, flagged
export type Modality = "fused" | "image" | "form";
export type Triage = "rescan" | "refer_flagged" | "refer_uncertain" | "no_flag";
export type Call = "present" | "absent" | "unclear"; // conformal set: {present}, {absent}, both

export interface UncertaintySplit {
  epistemic: number; // 0..1 normalized
  aleatoric: number; // 0..1 normalized
  total: number;
  method: "evidential" | "deep_ensemble" | "simulated";
}

// ---- Intake ----
export type Severity = 0 | 1 | 2 | 3; // none, mild, moderate, severe
export type SymptomKey =
  | "dysmenorrhea"
  | "deep_dyspareunia"
  | "chronic_pelvic_pain"
  | "painful_bowel_movements"
  | "urinary_symptoms_cyclical"
  | "trouble_conceiving";

export interface IntakeForm {
  language: Lang;
  age: number;
  menarcheAge?: number;
  cycle: "regular" | "irregular" | "unsure";
  symptoms: Record<SymptomKey, Severity>;
  painScore: number; // 0..10
  monthsSinceOnset?: number;
  treatmentsTried: string[];
  notes?: string; // short free text
  priorSurgeryFindings?: string; // leakage-audited, excluded from model by default
}

// ---- Scan and quality (the closed loop) ----
export type QualityIssue =
  | "shadowing"
  | "low_contrast"
  | "motion_blur"
  | "poor_coupling"
  | "structure_not_visible";

export interface FrameQuality {
  frame: number;
  adequate: boolean;
  score: number; // 0..1
  issues: QualityIssue[];
  view?: string; // required-view id this frame satisfies, if any
}
export interface RequiredView {
  id: string;
  labelKey: string;
} // from config.ts (TODO(clinical-review))

export interface ScanSession {
  frames: { src: string; width: number; height: number }[];
  quality: FrameQuality[];
  rescanAlternatives?: Record<number, { src: string; quality: FrameQuality }>;
  // frame index -> a better frame the "Re-scan" action reveals (simulates re-acquisition)
}

// ---- Regions and links ----
export interface Region {
  id: string;
  frame: number;
  label: string;
  finding: Finding | null;
  polygon: [number, number][]; // normalized 0..1
  description: string; // alt text
}
export interface FormLink {
  // Stage 2 linking
  id: string;
  field: SymptomKey | "notes";
  start?: number;
  end?: number; // char offsets if field is free text
  links: { regionId: string; weight: number }[];
  leakageFlag?: { reason: string };
  maskedEffect?: { triage: Triage; findings: Record<Finding, { p: number }> };
}

// ---- Model reads ----
export interface FindingRead {
  p: number;
  lo: number;
  hi: number;
  call: Call;
}
export interface ModalityRead {
  findings: Record<Finding, FindingRead>;
  uncertainty: UncertaintySplit;
  stageProbs?: [number, number, number, number]; // Stage 3 only
}

// ---- Visit ----
export interface VisitSummary {
  id: string;
  age: number;
  symptomsShort: string;
  triage: Triage;
  uncertainty: UncertaintySplit;
  feedback: "none" | "agreed" | "corrected";
  archetype: string;
}
export interface VisitDetail {
  id: string;
  intake: IntakeForm;
  scan: ScanSession;
  imageNote: string; // one-sentence image-quality summary
  regions: Region[];
  links: FormLink[];
  attention: { frame: number; grid: number[][] }[]; // 16x16
  reads: Record<Modality, ModalityRead>; // image is Stage 1; form and fused are Stage 2
  triage: { value: Triage; ruleId: string; reasonKey: string };
  conformal: { coverage: 0.8 | 0.9 | 0.95; setsByLabel: Record<Finding, Call> }[];
  groundTruth?: { findings: Finding[]; stage?: Stage }; // evaluation only
}

// ---- Feedback (recalibration loop) ----
export interface Feedback {
  visitId: string;
  at: string;
  agrees: boolean;
  correctedTriage?: Triage;
  reason?: string;
  surgicalFinding?: { date: string; findings: Finding[]; stage?: Stage };
}

// ---- Evaluation fixtures ----
export interface EvalFixtures {
  generatedAt: string;
  disclaimer: string; // "Simulated. Validates methods, not clinical TVUS performance."
  n: number;
  reliability: { bins: { conf: number; acc: number; n: number }[]; ece: number };
  coverage: { target: number; empirical: number }[];
  conformalQuantiles: { coverage: 0.8 | 0.9 | 0.95; qhat: number }[];
  riskCoverage: { deferred: number; error: number }[];
  uncertaintyVsError: { bin: number; errorRate: number; n: number }[];
  ablation?: {
    // Stage 2
    model: "image_only" | "form_only" | "fused";
    auc: Record<Finding, { mean: number; lo: number; hi: number }>;
    f1: { mean: number; lo: number; hi: number };
  }[];
  stageQwk?: { mean: number; lo: number; hi: number }; // Stage 3
}
