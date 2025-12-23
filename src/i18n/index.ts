/**
 * BA Fahrschule Internationalization (i18n) Setup
 * German (primary) + English support with dynamic switching
 */

import { I18n } from "i18n-js";
import * as Localization from "expo-localization";
import { useCallback, useSyncExternalStore } from "react";

import de from "./locales/de.json";
import en from "./locales/en.json";

// Create i18n instance
const i18n = new I18n({
  de,
  en,
});

// Set default locale to German
i18n.defaultLocale = "de";

// Get device locale and set as current (fallback to German)
const deviceLocale = Localization.getLocales()[0]?.languageCode;
i18n.locale = deviceLocale === "en" ? "en" : "de";

// Enable fallback to default locale
i18n.enableFallback = true;

// Store available locales
export const AVAILABLE_LOCALES = ["de", "en"] as const;
export type Locale = (typeof AVAILABLE_LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  de: "Deutsch",
  en: "English",
};

export const LOCALE_FLAGS: Record<Locale, string> = {
  de: "🇩🇪",
  en: "🇬🇧",
};

// Subscribers for locale changes
type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): Locale {
  return i18n.locale as Locale;
}

/**
 * Get current locale
 */
export function getCurrentLocale(): Locale {
  return i18n.locale as Locale;
}

/**
 * Set current locale and notify subscribers
 */
export function setLocale(locale: Locale): void {
  if (i18n.locale !== locale) {
    i18n.locale = locale;
    emitChange();
  }
}

/**
 * Get device's preferred locale
 */
export function getDeviceLocale(): Locale {
  const deviceLang = Localization.getLocales()[0]?.languageCode;
  return deviceLang === "en" ? "en" : "de";
}

/**
 * Translate function
 * @param key - Translation key (e.g., 'common.loading')
 * @param options - Interpolation options (e.g., { name: 'John' })
 */
export function t(key: string, options?: Record<string, string | number>): string {
  return i18n.t(key, options);
}

/**
 * Hook for using translations in components
 * Re-renders component when locale changes
 */
export function useTranslation() {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const translate = useCallback(
    (key: string, options?: Record<string, string | number>) => {
      return i18n.t(key, options);
    },
    [locale] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return {
    t: translate,
    locale,
    setLocale,
    locales: AVAILABLE_LOCALES,
    localeNames: LOCALE_NAMES,
    localeFlags: LOCALE_FLAGS,
    deviceLocale: getDeviceLocale(),
  };
}

// Export i18n instance for advanced usage
export { i18n };
export default i18n;
