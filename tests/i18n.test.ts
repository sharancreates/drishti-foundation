import { describe, expect, it } from "vitest";
import en from "../src/i18n/en.json";
import hi from "../src/i18n/hi.json";

describe("i18n dictionary parity", () => {
  const enKeys = Object.keys(en).filter((k) => !k.startsWith("_"));
  const hiKeys = Object.keys(hi).filter((k) => !k.startsWith("_"));

  it("has every en.json key in hi.json with non-empty text", () => {
    const missingInHi = enKeys.filter((k) => !(k in hi));
    expect(missingInHi).toEqual([]);

    for (const key of enKeys) {
      const val = (hi as Record<string, string>)[key];
      expect(typeof val).toBe("string");
      expect(val?.trim().length).toBeGreaterThan(0);
    }
  });

  it("has no extra orphaned keys in hi.json", () => {
    const extraInHi = hiKeys.filter((k) => !(k in en));
    expect(extraInHi).toEqual([]);
  });
});
