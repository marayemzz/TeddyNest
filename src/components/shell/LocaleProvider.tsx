"use client";

import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { LOCALE_KEY, setLocale, type Locale } from "@/lib/i18n";

type Ctx = { locale: Locale; changeLocale: (l: Locale) => void };
const LocaleContext = createContext<Ctx>({ locale: "ar", changeLocale: () => {} });

function applyDocument(l: Locale) {
  const d = document.documentElement;
  d.lang = l;
  d.dir = l === "en" ? "ltr" : "rtl";
  d.removeAttribute("data-pending");
}

/**
 * Holds the UI language. Arabic (RTL) is the default; English switches the page to LTR and Nunito.
 * Changing the language re-renders the app tree so every t() call picks up the new language.
 */
export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLoc] = useState<Locale>("ar");

  const changeLocale = useCallback((l: Locale) => {
    setLocale(l);
    localStorage.setItem(LOCALE_KEY, l);
    applyDocument(l);
    setLoc(l);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(LOCALE_KEY) === "en" ? "en" : "ar";
    setLocale(saved);
    applyDocument(saved);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved language once after mount
    setLoc(saved);
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, changeLocale }}>
      <Fragment key={locale}>{children}</Fragment>
    </LocaleContext.Provider>
  );
}

export const useLocale = () => useContext(LocaleContext);
