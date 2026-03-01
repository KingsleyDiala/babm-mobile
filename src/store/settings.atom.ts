/**
 * Settings State Atoms
 * Jotai atoms for app settings including language preference
 */

import { atom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setLocale, getDeviceLocale, type Locale } from "@/i18n";

// Custom storage for locale
const localeStorage = createJSONStorage<Locale | "system">(() => AsyncStorage);

/**
 * Language preference atom (persisted)
 * - "system" = follow device language
 * - "de" = German
 * - "en" = English
 */
export const languagePreferenceAtom = atomWithStorage<Locale | "system">(
  "language-preference",
  "system",
  localeStorage
);

// --- Tab Bar Style ---

export type TabBarStyle = "classic" | "floating";

const tabBarStyleStorage = createJSONStorage<TabBarStyle>(() => AsyncStorage);

/**
 * Tab bar style preference atom (persisted)
 * - "classic" = full-width blur tab bar (default)
 * - "floating" = floating pill-shaped tab bar
 */
export const tabBarStyleAtom = atomWithStorage<TabBarStyle>(
  "tab-bar-style",
  "classic",
  tabBarStyleStorage
);

/**
 * Action atom to change language
 * Updates both the persisted preference and the i18n locale
 */
export const setLanguageAtom = atom(null, (_get, set, language: Locale | "system") => {
  set(languagePreferenceAtom, language);

  // Update the i18n locale immediately
  const actualLocale = language === "system" ? getDeviceLocale() : language;
  setLocale(actualLocale);
});
