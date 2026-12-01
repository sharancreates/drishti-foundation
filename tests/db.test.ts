import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Feedback, VisitDetail } from "../src/data/types";

const memVisits = new Map<string, VisitDetail>();
const memFeedback = new Map<string, Feedback>();

vi.mock("idb", () => ({
  openDB: async () => ({
    put: async (store: string, val: VisitDetail | Feedback) => {
      if (store === "visits") memVisits.set((val as VisitDetail).id, val as VisitDetail);
      if (store === "feedback") memFeedback.set((val as Feedback).visitId, val as Feedback);
    },
    get: async (store: string, key: string) => {
      if (store === "visits") return memVisits.get(key);
      if (store === "feedback") return memFeedback.get(key);
      return undefined;
    },
    getAll: async (store: string) => {
      if (store === "visits") return Array.from(memVisits.values());
      if (store === "feedback") return Array.from(memFeedback.values());
      return [];
    },
    transaction: () => ({
      objectStore: (store: string) => ({
        clear: async () => {
          if (store === "visits") memVisits.clear();
          if (store === "feedback") memFeedback.clear();
        },
      }),
      done: Promise.resolve(),
    }),
  }),
}));

import { localStore, serializeFeedbackCsv, serializeFeedbackJson } from "../src/data/db";

describe("localStore and feedback export", () => {
  beforeEach(async () => {
    await localStore.deleteAll();
  });

  it("saves feedback, exports JSON and CSV with required fields, and deletes all", async () => {
    const fb: Feedback = {
      visitId: "SR-0007",
      at: "2026-12-01T12:00:00Z",
      agrees: false,
      correctedTriage: "refer_uncertain",
      reason: "Borderline image quality",
      surgicalFinding: {
        date: "2026-12-15",
        findings: ["ovarian_endometrioma"],
        stage: 2,
      },
    };

    await localStore.saveFeedback(fb);
    const list = await localStore.listFeedback();
    expect(list).toHaveLength(1);
    expect(list[0]).toEqual(fb);

    const jsonText = serializeFeedbackJson(list);
    const parsed = JSON.parse(jsonText) as Feedback[];
    expect(parsed[0]?.visitId).toBe("SR-0007");
    expect(parsed[0]?.correctedTriage).toBe("refer_uncertain");
    expect(parsed[0]?.surgicalFinding?.stage).toBe(2);

    const csvText = serializeFeedbackCsv(list);
    expect(csvText).toContain("visitId,at,agrees,correctedTriage,reason,surgicalDate,surgicalFindings,surgicalStage");
    expect(csvText).toContain("SR-0007,2026-12-01T12:00:00Z,false,refer_uncertain,Borderline image quality,2026-12-15,ovarian_endometrioma,2");

    await localStore.deleteAll();
    expect(await localStore.listFeedback()).toEqual([]);
  });
});
