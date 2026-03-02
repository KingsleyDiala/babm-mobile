/**
 * OptionsSheet
 * Reusable bottom sheet for displaying a list of action options.
 * Each option shows an icon, label, description, and chevron.
 */

import React from "react";
import { View, Text, Pressable } from "react-native";
import { ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { BottomSheet } from "./BottomSheet";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";

export interface OptionsSheetOption {
  icon: React.ComponentType<{ size: number; color: string }>;
  label: string;
  description: string;
  onPress: () => void;
  color: string;
  danger?: boolean;
}

export interface OptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: OptionsSheetOption[];
}

export function OptionsSheet({ visible, onClose, title, options }: OptionsSheetProps) {
  const styles = useOptionsSheetStyles();
  const { colors } = useStyles();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      showCloseButton={false}
      showHandle={true}
    >
      <View style={styles.optionsContainer}>
        {options.map((option, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              option.onPress();
            }}
          >
            <View style={[styles.optionIconContainer, { backgroundColor: option.color + "15" }]}>
              <option.icon size={22} color={option.color} />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionLabel, option.danger && { color: colors.error }]}>
                {option.label}
              </Text>
              <Text style={styles.optionDescription}>{option.description}</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const useOptionsSheetStyles = createThemedStyles((colors, isDark) => ({
  optionsContainer: {
    gap: spacing[2],
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[4],
    backgroundColor: isDark ? colors.background : colors.surface,
    borderRadius: borderRadius.md,
    ...(isDark ? {} : { borderWidth: 1, borderColor: colors.border }),
  },
  optionItemPressed: {
    opacity: 0.7,
  },
  optionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  optionContent: {
    flex: 1,
    marginLeft: 14,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  optionDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
}));
