import en from "./en.json";
import hi from "./hi.json";

export type Lang = "en" | "hi";
export type I18nKey = keyof typeof en;

// TODO(clinical-review): Every Hindi string in hi.json must be reviewed by a native-speaking clinician.
const dictionaries: Record<Lang, Record<string, string>> = {
  en,
  hi,
};

export function t(
  key: I18nKey,
  lang: Lang,
  vars?: Record<string, string | number>
): string {
  const dict = dictionaries[lang];
  let value = dict[key] ?? en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      value = value.replaceAll(`{${k}}`, String(v));
    }
  }
  return value;
}
