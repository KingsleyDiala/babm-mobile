/**
 * Language Selector Component
 * Allows users to switch between German and English
 */

import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from "react-native";
import { Check, Globe } from "lucide-react-native";
import { useAtom, useAtomValue } from "jotai";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation, AVAILABLE_LOCALES, LOCALE_NAMES, LOCALE_FLAGS, type Locale } from "@/i18n";
import { languagePreferenceAtom, setLanguageAtom } from "@/store";
import { spacing, borderRadius, textStyles, iconSizes } from "@/theme";
import { Card } from "./Card";

interface LanguageSelectorProps {
  style?: ViewStyle;
  showSystemOption?: boolean;
}

export function LanguageSelector({ style, showSystemOption = true }: LanguageSelectorProps) {
  const { colors } = useTheme();
  const { t, deviceLocale } = useTranslation();
  const [languagePreference, setLanguage] = useAtom(languagePreferenceAtom);

  const handleSelect = (locale: Locale | "system") => {
    setLanguage(locale);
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

  return (
    <View style={style}>
      {options.map((option) => {
        const isSelected = languagePreference === option.value;
        return (
          <TouchableOpacity
            key={option.value}
            onPress={() => handleSelect(option.value)}
            activeOpacity={0.7}
          >
            <Card
              style={{
                ...styles.option,
                ...(isSelected && {
                  borderColor: colors.primary,
                  borderWidth: 2,
                }),
              }}
              padding="base"
            >
              <View style={styles.optionContent}>
                {option.flag && <Text style={styles.flag}>{option.flag}</Text>}
                <Text
                  style={[
                    styles.optionLabel,
                    { color: colors.text },
                    isSelected && { fontWeight: "600" },
                  ]}
                >
                  {option.label}
                </Text>
              </View>
              {isSelected && <Check size={iconSizes.md} color={colors.primary} />}
            </Card>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/**
 * Compact Language Toggle for headers/toolbars
 */
interface LanguageToggleProps {
  style?: ViewStyle;
}

export function LanguageToggle({ style }: LanguageToggleProps) {
  const { colors } = useTheme();
  const { locale, setLocale, localeFlags } = useTranslation();

  const handleToggle = () => {
    const newLocale = locale === "de" ? "en" : "de";
    setLocale(newLocale);
  };

  return (
    <TouchableOpacity
      onPress={handleToggle}
      style={[
        styles.toggle,
        { backgroundColor: colors.surface, borderColor: colors.border },
        style,
      ]}
      activeOpacity={0.7}
    >
      <Globe size={iconSizes.sm} color={colors.textSecondary} />
      <Text style={[styles.toggleText, { color: colors.text }]}>
        {localeFlags[locale]} {locale.toUpperCase()}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  flag: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  optionLabel: {
    ...textStyles.body,
  },
  toggle: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    gap: spacing.xs,
  },
  toggleText: {
    ...textStyles.labelSmall,
  },
});
