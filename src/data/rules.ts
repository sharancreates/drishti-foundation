import { config } from "./config";
import type {
  Call,
  Finding,
  FormLink,
  FrameQuality,
  Triage,
  UncertaintySplit,
  VisitSummary,
} from "./types";

/**
 * Per-label conformal call.
 * Phase 2 replaces this with split conformal on a real calibration set.
 * A set at higher coverage (larger qhat) is never narrower than at lower coverage.
 */
export function conformalCall(p: number, qhat: number): Call {
  const threshold = 1 - qhat;
  const includePresent = p >= threshold;
  const includeAbsent = 1 - p >= threshold;

  if (includePresent && includeAbsent) {
    return "unclear";
  }
  if (includePresent) {
    return "present";
  }
  if (includeAbsent) {
    return "absent";
  }
  // Empty set fallback when qhat < 0.5 and p is near 0.5
  return "unclear";
}

export interface TriageInput {
  quality: FrameQuality[];
  calls: Record<Finding, Call>;
  uncertainty: UncertaintySplit;
  limitedImage?: boolean;
  deferThreshold?: number;
}

export interface TriageResult {
  value: Triage;
  ruleId: string;
  reasonKey: string;
}

/**
 * Evaluate triage action (first match wins).
 */
export function evaluateTriage({
  quality,
  calls,
  uncertainty,
  limitedImage = false,
  deferThreshold = config.thresholds.deferThreshold,
}: TriageInput): TriageResult {
  const metViews = new Set(
    quality.filter((q) => q.adequate && q.view).map((q) => q.view as string)
  );
  const allRequiredViewsMet = config.requiredViews.every((v) =>
    metViews.has(v.id)
  );
  const allFramesAdequate = quality.length > 0 && quality.every((q) => q.adequate);

  // Rule 1: rescan
  if (!limitedImage && (!allRequiredViewsMet || !allFramesAdequate)) {
    return {
      value: "rescan",
      ruleId: "rule_1_rescan",
      reasonKey: "triage.reason.rescan",
    };
  }

  // Rule 2: refer_flagged
  const callValues = Object.values(calls);
  if (callValues.some((c) => c === "present")) {
    return {
      value: "refer_flagged",
      ruleId: "rule_2_flagged",
      reasonKey: "triage.reason.flagged",
    };
  }

  // Rule 3: refer_uncertain
  if (
    callValues.some((c) => c === "unclear") ||
    uncertainty.total >= deferThreshold ||
    limitedImage
  ) {
    const reasonKey =
      uncertainty.epistemic >= uncertainty.aleatoric
        ? "triage.reason.epistemic"
        : "triage.reason.aleatoric";
    return {
      value: "refer_uncertain",
      ruleId: "rule_3_uncertain",
      reasonKey,
    };
  }

  // Rule 4: no_flag
  return {
    value: "no_flag",
    ruleId: "rule_4_no_flag",
    reasonKey: "triage.reason.no_flag",
  };
}

const TRIAGE_RANK: Record<Triage, number> = {
  rescan: 0,
  refer_uncertain: 1,
  refer_flagged: 2,
  no_flag: 3,
};

/**
 * Default visit list sort:
 * rescan, refer_uncertain, refer_flagged, no_flag;
 * within each, higher total uncertainty first, then ID ascending.
 */
export function sortVisits(visits: VisitSummary[]): VisitSummary[] {
  return [...visits].sort((a, b) => {
    const rankDiff = TRIAGE_RANK[a.triage] - TRIAGE_RANK[b.triage];
    if (rankDiff !== 0) return rankDiff;
    const uncDiff = b.uncertainty.total - a.uncertainty.total;
    if (Math.abs(uncDiff) > 1e-9) return uncDiff;
    return a.id.localeCompare(b.id);
  });
}

/**
 * Stage 2 attention linking: derive active region and field IDs from hover/pin state.
 */
export function getActiveLinkedIds(
  links: FormLink[],
  hoverFieldId: string | null,
  hoverRegionId: string | null,
  pinnedFieldIds: string[],
  minWeight = config.thresholds.attentionLinkMinWeight
): { activeRegionIds: string[]; activeFieldIds: string[] } {
  const activeFieldSet = new Set<string>(pinnedFieldIds);
  if (hoverFieldId) {
    activeFieldSet.add(hoverFieldId);
  }

  const activeRegionSet = new Set<string>();
  for (const link of links) {
    const strongLinks = link.links.filter((l) => l.weight >= minWeight);
    if (activeFieldSet.has(link.id) || activeFieldSet.has(link.field)) {
      for (const l of strongLinks) {
        activeRegionSet.add(l.regionId);
      }
    }
    if (hoverRegionId && strongLinks.some((l) => l.regionId === hoverRegionId)) {
      activeFieldSet.add(link.id);
      activeRegionSet.add(hoverRegionId);
    }
  }

  return {
    activeRegionIds: Array.from(activeRegionSet),
    activeFieldIds: Array.from(activeFieldSet),
  };
}
