"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

export type ShopTheme = "light" | "dark";
export type ShopLang = "id" | "en";

const THEME_KEY = "tbh_shop_theme";
const LANG_KEY = "tbh_shop_lang";
const THEME_EVENT = "tbh-shop-theme-change";
const LANG_EVENT = "tbh-shop-lang-change";

interface PreferencesContextValue {
  theme: ShopTheme;
  isDark: boolean;
  setTheme: (next: ShopTheme) => void;
  toggleTheme: () => void;
  lang: ShopLang;
  setLang: (next: ShopLang) => void;
  toggleLang: () => void;
  /** Quick inline bilingual helper: returns Indonesian when lang === "id", English when lang === "en". */
  tr: (idText: string, enText: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  theme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
  lang: "id",
  setLang: () => {},
  toggleLang: () => {},
  tr: (idText) => idText,
});

function readTheme(): ShopTheme {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    /* ignore */
  }
  return "light";
}

function readLang(): ShopLang {
  if (typeof window === "undefined") return "id";
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "id") return saved;
  } catch {
    /* ignore */
  }
  return "id";
}

function subscribeTheme(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(THEME_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(THEME_EVENT, callback);
  };
}

function subscribeLang(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === LANG_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

const getServerTheme = (): ShopTheme => "light";
const getServerLang = (): ShopLang => "id";

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, getServerTheme);
  const lang = useSyncExternalStore(subscribeLang, readLang, getServerLang);

  // Sync HTML attributes for storefront dark mode & language accessibility.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("shop-dark", theme === "dark");
    html.lang = lang;
  }, [theme, lang]);

  const setTheme = useCallback((next: ShopTheme) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(readTheme() === "dark" ? "light" : "dark");
  }, [setTheme]);

  const setLang = useCallback((next: ShopLang) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(LANG_EVENT));
  }, []);

  const toggleLang = useCallback(() => {
    setLang(readLang() === "en" ? "id" : "en");
  }, [setLang]);

  const tr = useCallback(
    (idText: string, enText: string) => (lang === "en" ? enText : idText),
    [lang],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme,
      isDark: theme === "dark",
      setTheme,
      toggleTheme,
      lang,
      setLang,
      toggleLang,
      tr,
    }),
    [theme, setTheme, toggleTheme, lang, setLang, toggleLang, tr],
  );

  return (
    <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
