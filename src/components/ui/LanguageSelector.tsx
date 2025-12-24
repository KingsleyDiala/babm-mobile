/**
 * Language Selector Component
 * Allows users to switch between German and English
 */

import { useState, useEffect, useImperativeHandle, forwardRef } from "react";
import { View, Text, TouchableOpacity, ViewStyle } from "react-native";
import { Check, Globe } from "lucide-react-native";
import { useAtom, useSetAtom } from "jotai";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation, AVAILABLE_LOCALES, LOCALE_NAMES, LOCALE_FLAGS, type Locale } from "@/i18n";
import { languagePreferenceAtom, setLanguageAtom } from "@/store";
import { Card } from "./Card";

export interface LanguageSelectorRef {
  applySelection: () => void;
  resetSelection: () => void;
}

interface LanguageSelectorProps {
  style?: ViewStyle;
  showSystemOption?: boolean;
  /** When true, language changes immediately on selection (default: false) */
  immediate?: boolean;
  /** Callback when language is applied (for deferred mode) */
  onApply?: (locale: Locale | "system") => void;
}

const useLanguageSelectorStyles = createThemedStyles((colors) => ({
  option: {},
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
  },
  cardNormal: {},
  leftContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  flag: {
    fontSize: 24,
    marginRight: 12,
  },
  optionText: {
    fontSize: 16,
    color: colors.text,
  },
  optionTextSelected: {
    fontWeight: "600",
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 4,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
  },
  cardMargin: {
    marginBottom: 8,
  },
}));

export const LanguageSelector = forwardRef<LanguageSelectorRef, LanguageSelectorProps>(
  function LanguageSelector({ style, showSystemOption = false, immediate = false, onApply }, ref) {
    const { colors, iconSizes } = useStyles();
    const styles = useLanguageSelectorStyles();
    const { t, deviceLocale } = useTranslation();
    const [languagePreference] = useAtom(languagePreferenceAtom);
    const setLanguage = useSetAtom(setLanguageAtom);

    // Track pending selection (only used when immediate=false)
    const [pendingSelection, setPendingSelection] = useState<Locale | "system">(
      languagePreference || "de"
    );

    // Reset pending selection when modal opens with current preference
    useEffect(() => {
      setPendingSelection(languagePreference || "de");
    }, [languagePreference]);

    // Expose methods for parent to call
    useImperativeHandle(ref, () => ({
      applySelection: () => {
        setLanguage(pendingSelection);
        onApply?.(pendingSelection);
      },
      resetSelection: () => {
        setPendingSelection(languagePreference || "de");
      },
    }));

    const handleSelect = (locale: Locale | "system") => {
      if (immediate) {
        // Apply immediately
        setLanguage(locale);
        onApply?.(locale);
      } else {
        // Just update pending selection
        setPendingSelection(locale);
      }
    };

    const options: Array<{ value: Locale | "system"; label: string; flag?: string }> = [
      ...(showSystemOption
        ? [
            {
              value: "system" as const,
              label: `${t("student.profile.language")} (${LOCALE_NAMES[deviceLocale]})`,
              flag: LOCALE_FLAGS[deviceLocale],
            },
          ]
        : []),
      ...AVAILABLE_LOCALES.map((locale) => ({
        value: locale,
        label: LOCALE_NAMES[locale],
        flag: LOCALE_FLAGS[locale],
      })),
    ];

    // Use pending selection for display when in deferred mode
    const currentSelection = immediate ? languagePreference : pendingSelection;

    return (
      <View style={style}>
        {options.map((option) => {
          const isSelected = currentSelection === option.value;
          return (
            <TouchableOpacity
              key={option.value}
              onPress={() => handleSelect(option.value)}
              activeOpacity={0.7}
            >
              <Card
                style={[styles.cardMargin, isSelected ? styles.cardSelected : styles.cardNormal]}
                padding="base"
              >
                <View style={styles.cardContent}>
                  <View style={styles.leftContent}>
                    {option.flag && <Text style={styles.flag}>{option.flag}</Text>}
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {option.label}
                    </Text>
                  </View>
                  {isSelected && <Check size={iconSizes.md} color={colors.primary} />}
                </View>
              </Card>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }
);

/**
 * Compact Language Toggle for headers/toolbars
 */
interface LanguageToggleProps {
  style?: ViewStyle;
}

export function LanguageToggle({ style }: LanguageToggleProps) {
  const { colors, iconSizes } = useStyles();
  const styles = useLanguageSelectorStyles();
  const { locale, setLocale, localeFlags } = useTranslation();

  const handleToggle = () => {
    const newLocale = locale === "de" ? "en" : "de";
    setLocale(newLocale);
  };

  return (
    <TouchableOpacity
      onPress={handleToggle}
      style={[styles.toggleButton, style]}
      activeOpacity={0.7}
    >
      <Globe size={iconSizes.sm} color={colors.textSecondary} />
      <Text style={styles.toggleText}>
        {localeFlags[locale]} {locale.toUpperCase()}
      </Text>
    </TouchableOpacity>
  );
}
