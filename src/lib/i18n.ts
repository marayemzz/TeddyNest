import { en } from "./en";

export type Locale = "ar" | "en";
export const LOCALE_KEY = "teddynest:locale";

let current: Locale = "ar";

/** The language the UI renders in. Set once by the LocaleProvider before the app tree renders. */
export const getLocale = () => current;
export const isEn = () => current === "en";

export function setLocale(l: Locale) {
  current = l;
}

/**
 * Translate a UI string. Arabic is the source language and the key; English comes from en.ts.
 * Placeholders {0}, {1} … are filled with the extra arguments.
 */
export function t(key: string, ...args: (string | number)[]): string {
  let s = current === "en" ? (en[key] ?? key) : key;
  if (args.length) s = s.replace(/\{(\d+)\}/g, (m, i) => (args[Number(i)] !== undefined ? String(args[Number(i)]) : m));
  return s;
}
