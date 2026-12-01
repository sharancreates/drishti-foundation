import { create } from "zustand";
import type { Lang } from "../i18n/t";

const LANG_STORAGE_KEY = "second-read-lang";

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "en" || saved === "hi") {
      return saved;
    }
  } catch {
    // Storage unavailable; fall back to English.
  }
  return "en";
}

interface SessionState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  hoverFieldId: string | null;
  hoverRegionId: string | null;
  pinnedFieldIds: string[];
  setHoverField: (fieldId: string | null) => void;
  setHoverRegion: (regionId: string | null) => void;
  togglePinField: (fieldId: string) => void;
  clearLinking: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  lang: getInitialLang(),
  setLang: (lang) => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors.
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
    set({ lang });
  },
  hoverFieldId: null,
  hoverRegionId: null,
  pinnedFieldIds: [],
  setHoverField: (hoverFieldId) => set({ hoverFieldId }),
  setHoverRegion: (hoverRegionId) => set({ hoverRegionId }),
  togglePinField: (fieldId) =>
    set((s) => ({
      pinnedFieldIds: s.pinnedFieldIds.includes(fieldId)
        ? s.pinnedFieldIds.filter((id) => id !== fieldId)
        : [...s.pinnedFieldIds, fieldId],
    })),
  clearLinking: () =>
    set({ hoverFieldId: null, hoverRegionId: null, pinnedFieldIds: [] }),
}));
