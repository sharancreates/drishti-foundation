import { describe, expect, it } from "vitest";
import {
  conformalCall,
  evaluateTriage,
  getActiveLinkedIds,
  sortVisits,
} from "../src/data/rules";
import type {
  Call,
  Finding,
  FormLink,
  FrameQuality,
  UncertaintySplit,
  VisitSummary,
} from "../src/data/types";

const allAdequateViews: FrameQuality[] = [
  { frame: 0, adequate: true, score: 0.85, issues: [], view: "uterus_sagittal" },
  { frame: 1, adequate: true, score: 0.82, issues: [], view: "left_ovary" },
  { frame: 2, adequate: true, score: 0.88, issues: [], view: "right_ovary" },
  { frame: 3, adequate: true, score: 0.81, issues: [], view: "posterior_compartment" },
];

const absentCalls: Record<Finding, Call> = {
  ovarian_endometrioma: "absent",
  deep_infiltrating: "absent",
  superficial_peritoneal: "absent",
  bowel: "absent",
  bladder: "absent",
};

const lowUncertainty: UncertaintySplit = {
  epistemic: 0.12,
  aleatoric: 0.14,
  total: 0.26,
  method: "simulated",
};

describe("conformalCall", () => {
  it("is monotonic in coverage: set at higher qhat is never narrower", () => {
    const qhats = [0.6, 0.78, 0.9];
    const setSize = (c: Call) => (c === "unclear" ? 2 : 1);

    for (let p = 0.01; p <= 0.99; p += 0.02) {
      const calls = qhats.map((q) => conformalCall(p, q));
      expect(setSize(calls[1]!)).toBeGreaterThanOrEqual(setSize(calls[0]!));
      expect(setSize(calls[2]!)).toBeGreaterThanOrEqual(setSize(calls[1]!));

      // A single-element call cannot flip to its opposite at higher coverage
      if (calls[0] === "present") expect(calls[1]).not.toBe("absent");
      if (calls[0] === "absent") expect(calls[1]).not.toBe("present");
    }
  });
});

describe("evaluateTriage", () => {
  it("returns rescan when any frame is inadequate", () => {
    const quality = allAdequateViews.map((q, idx) =>
      idx === 1 ? { ...q, adequate: false, issues: ["shadowing" as const] } : q
    );
    const res = evaluateTriage({
      quality,
      calls: absentCalls,
      uncertainty: lowUncertainty,
    });
    expect(res.value).toBe("rescan");
    expect(res.ruleId).toBe("rule_1_rescan");
  });

  it("returns rescan when a required view is missing", () => {
    const quality = allAdequateViews.slice(0, 3);
    const res = evaluateTriage({
      quality,
      calls: absentCalls,
      uncertainty: lowUncertainty,
    });
    expect(res.value).toBe("rescan");
  });

  it("returns refer_flagged when any finding call is present", () => {
    const res = evaluateTriage({
      quality: allAdequateViews,
      calls: { ...absentCalls, ovarian_endometrioma: "present" },
      uncertainty: lowUncertainty,
    });
    expect(res.value).toBe("refer_flagged");
    expect(res.ruleId).toBe("rule_2_flagged");
  });

  it("returns refer_uncertain with epistemic reason when epistemic dominates", () => {
    const res = evaluateTriage({
      quality: allAdequateViews,
      calls: absentCalls,
      uncertainty: { epistemic: 0.45, aleatoric: 0.24, total: 0.69, method: "simulated" },
    });
    expect(res.value).toBe("refer_uncertain");
    expect(res.ruleId).toBe("rule_3_uncertain");
    expect(res.reasonKey).toBe("triage.reason.epistemic");
  });

  it("returns refer_uncertain with aleatoric reason when call is unclear and aleatoric dominates", () => {
    const res = evaluateTriage({
      quality: allAdequateViews,
      calls: { ...absentCalls, superficial_peritoneal: "unclear" },
      uncertainty: { epistemic: 0.15, aleatoric: 0.38, total: 0.53, method: "simulated" },
    });
    expect(res.value).toBe("refer_uncertain");
    expect(res.reasonKey).toBe("triage.reason.aleatoric");
  });

  it("blocks no_flag when limitedImage is true", () => {
    const quality = allAdequateViews.map((q, idx) =>
      idx === 1 ? { ...q, adequate: false } : q
    );
    const res = evaluateTriage({
      quality,
      calls: absentCalls,
      uncertainty: lowUncertainty,
      limitedImage: true,
    });
    expect(res.value).toBe("refer_uncertain");
    expect(res.ruleId).toBe("rule_3_uncertain");
  });

  it("returns no_flag when all views adequate, all absent, low uncertainty, and not limitedImage", () => {
    const res = evaluateTriage({
      quality: allAdequateViews,
      calls: absentCalls,
      uncertainty: lowUncertainty,
    });
    expect(res.value).toBe("no_flag");
    expect(res.ruleId).toBe("rule_4_no_flag");
    expect(res.reasonKey).toBe("triage.reason.no_flag");
  });
});

describe("sortVisits", () => {
  it("sorts by triage priority, then higher total uncertainty, then ID", () => {
    const mk = (id: string, triage: VisitSummary["triage"], total: number): VisitSummary => ({
      id,
      age: 30,
      symptomsShort: "painful periods",
      triage,
      uncertainty: { epistemic: total / 2, aleatoric: total / 2, total, method: "simulated" },
      feedback: "none",
      archetype: "test",
    });

    const sorted = sortVisits([
      mk("SR-0004", "no_flag", 0.2),
      mk("SR-0002", "refer_flagged", 0.3),
      mk("SR-0003", "refer_uncertain", 0.5),
      mk("SR-0005", "refer_uncertain", 0.8),
      mk("SR-0001", "rescan", 0.4),
    ]);

    expect(sorted.map((v) => v.id)).toEqual([
      "SR-0001",
      "SR-0005",
      "SR-0003",
      "SR-0002",
      "SR-0004",
    ]);
  });
});

describe("getActiveLinkedIds", () => {
  const links: FormLink[] = [
    {
      id: "l1",
      field: "dysmenorrhea",
      links: [
        { regionId: "reg_0", weight: 0.6 },
        { regionId: "reg_1", weight: 0.1 },
      ],
    },
  ];

  it("links fields and regions with weight >= 0.15", () => {
    const res = getActiveLinkedIds(links, "dysmenorrhea", null, []);
    expect(res.activeRegionIds).toEqual(["reg_0"]);
    expect(res.activeFieldIds).toEqual(["dysmenorrhea"]);
  });
});
