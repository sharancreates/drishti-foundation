import { staticSource } from "./adapter";
import { config } from "./config";
import type {
  FrameQuality,
  IntakeForm,
  Modality,
  ModalityRead,
} from "./types";

export interface Predictor {
  assessFrame(img: ImageData): Promise<FrameQuality>;
  predict(input: {
    frames: ImageData[];
    intake?: IntakeForm;
    modality: Modality;
  }): Promise<ModalityRead>;
  predictMasked(input: {
    visitId: string;
    fieldIds: string[];
  }): Promise<ModalityRead>;
}

/**
 * Phase 1 simulated predictor: reads precomputed fixtures from staticSource.
 * Phase 2 replaces this with ONNX Runtime Web or a local Python service.
 */
export const simulatedPredictor: Predictor = {
  async assessFrame() {
    return {
      frame: 0,
      adequate: true,
      score: 0.86,
      issues: [],
    };
  },

  async predict({ modality }) {
    const visits = await staticSource.listVisits();
    const first = visits[0];
    if (!first) {
      throw new Error("No visits available for simulated prediction.");
    }
    const detail = await staticSource.getVisit(first.id);
    return detail.reads[modality];
  },

  async predictMasked({ visitId, fieldIds }) {
    const detail = await staticSource.getVisit(visitId);
    const baseRead = detail.reads.fused;
    const maskedLink = detail.links.find(
      (l) => l.maskedEffect && (fieldIds.includes(l.id) || fieldIds.includes(l.field))
    );
    if (!maskedLink?.maskedEffect) {
      return baseRead;
    }

    const updatedFindings = { ...baseRead.findings };
    for (const f of config.findings) {
      const override = maskedLink.maskedEffect.findings[f];
      if (override) {
        updatedFindings[f] = {
          ...updatedFindings[f],
          p: override.p,
          call: override.p >= 0.65 ? "present" : override.p <= 0.35 ? "absent" : "unclear",
        };
      }
    }

    return {
      ...baseRead,
      findings: updatedFindings,
    };
  },
};
