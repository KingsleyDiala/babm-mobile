/**
 * Component Presets
 * Reusable style presets for consistent UI across the app
 *
 * Usage:
 * ```tsx
 * import { useComponentPresets } from "@/styles";
 *
 * function MyComponent() {
 *   const presets = useComponentPresets();
 *   return <View style={presets.card.base}>...</View>;
 * }
 * ```
 */

import { ViewStyle, TextStyle } from "react-native";
import { useStyles } from "./useStyles";
import { useMemo } from "react";

/**
 * Hook to get theme-aware component presets
 */
export function useComponentPresets() {
  const { colors, shadows, spacing, borderRadius, fontSize, fontWeight } = useStyles();

  return useMemo(
    () => ({
      // ========================================
      // Card Presets
      // ========================================
      card: {
        /** Base card with white background, border, and shadow */
        base: {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          ...shadows.sm,
        } as ViewStyle,

        /** Card without border */
        noBorder: {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          ...shadows.base,
        } as ViewStyle,

        /** Card with elevated shadow */
        elevated: {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          ...shadows.md,
        } as ViewStyle,

        /** Flat card - no shadow */
        flat: {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          borderWidth: 1,
          borderColor: colors.border,
        } as ViewStyle,

        /** Card with padding included */
        padded: {
          backgroundColor: colors.card,
          borderRadius: borderRadius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing[4],
          ...shadows.sm,
        } as ViewStyle,
      },

      // ========================================
      // Container Presets
      // ========================================
      container: {
        /** Screen container - full flex with background */
        screen: {
          flex: 1,
          backgroundColor: colors.background,
        } as ViewStyle,

        /** ScrollView content container */
        scrollContent: {
          padding: spacing[4],
          paddingBottom: spacing[10],
        } as ViewStyle,

        /** ScrollView content with extra bottom padding */
        scrollContentLarge: {
          padding: spacing[4],
          paddingBottom: spacing[16],
        } as ViewStyle,

        /** Centered content container */
        centered: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
        } as ViewStyle,

        /** Row with space between */
        rowBetween: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        } as ViewStyle,

        /** Row with center alignment */
        rowCenter: {
          flexDirection: "row",
          alignItems: "center",
        } as ViewStyle,

        /** Row with gap */
        rowGap: {
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[2],
        } as ViewStyle,
      },

      // ========================================
      // Section Presets
      // ========================================
      section: {
        /** Standard section with margin bottom */
        base: {
          marginBottom: spacing[6],
        } as ViewStyle,

        /** Section with horizontal padding */
        padded: {
          paddingHorizontal: spacing[4],
          marginBottom: spacing[6],
        } as ViewStyle,

        /** Tight section spacing */
        tight: {
          marginBottom: spacing[4],
        } as ViewStyle,

        /** Large section spacing */
        large: {
          marginBottom: spacing[8],
        } as ViewStyle,
      },

      // ========================================
      // Header Presets
      // ========================================
      header: {
        /** Screen title - large bold text */
        screenTitle: {
          fontSize: fontSize["2xl"],
          fontWeight: fontWeight.bold,
          color: colors.text,
        } as TextStyle,

        /** Screen subtitle */
        screenSubtitle: {
          fontSize: fontSize.sm,
          color: colors.textSecondary,
          marginTop: spacing[1],
        } as TextStyle,

        /** Section title */
        sectionTitle: {
          fontSize: fontSize.lg,
          fontWeight: fontWeight.semibold,
          color: colors.text,
          marginBottom: spacing[3],
        } as TextStyle,

        /** Section title with primary color */
        sectionTitlePrimary: {
          fontSize: fontSize.base,
          fontWeight: fontWeight.semibold,
          color: colors.primary,
          marginBottom: spacing[3],
        } as TextStyle,

        /** Card/Item title */
        itemTitle: {
          fontSize: fontSize.base,
          fontWeight: fontWeight.semibold,
          color: colors.text,
        } as TextStyle,

        /** Card/Item subtitle */
        itemSubtitle: {
          fontSize: fontSize.sm,
          color: colors.textSecondary,
        } as TextStyle,

        /** Header row container */
        row: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: spacing[4],
        } as ViewStyle,
      },

      // ========================================
      // Text Presets
      // ========================================
      text: {
        /** Body text */
        body: {
          fontSize: fontSize.base,
          color: colors.text,
          lineHeight: fontSize.base * 1.5,
        } as TextStyle,

        /** Small text */
        small: {
          fontSize: fontSize.sm,
          color: colors.text,
        } as TextStyle,

        /** Caption text */
        caption: {
          fontSize: fontSize.xs,
          color: colors.textSecondary,
        } as TextStyle,

        /** Label text */
        label: {
          fontSize: fontSize.xs,
          color: colors.textSecondary,
          marginBottom: spacing[2],
        } as TextStyle,

        /** Link text */
        link: {
          fontSize: fontSize.sm,
          fontWeight: fontWeight.medium,
          color: colors.primary,
        } as TextStyle,

        /** Value/stat text */
        value: {
          fontSize: fontSize["2xl"],
          fontWeight: fontWeight.bold,
          color: colors.text,
        } as TextStyle,
      },

      // ========================================
      // Icon Background Presets
      // ========================================
      iconBackground: {
        /** Small icon background (40x40) */
        small: {
          width: 40,
          height: 40,
          borderRadius: 20,
          alignItems: "center",
          justifyContent: "center",
        } as ViewStyle,

        /** Medium icon background (48x48) */
        medium: {
          width: 48,
          height: 48,
          borderRadius: 24,
          alignItems: "center",
          justifyContent: "center",
        } as ViewStyle,

        /** Large icon background (56x56) */
        large: {
          width: 56,
          height: 56,
          borderRadius: 28,
          alignItems: "center",
          justifyContent: "center",
        } as ViewStyle,

        /** Extra large icon background (64x64) */
        xl: {
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: "center",
          justifyContent: "center",
        } as ViewStyle,
      },

      // ========================================
      // List Item Presets
      // ========================================
      listItem: {
        /** Base list item container */
        base: {
          flexDirection: "row",
          alignItems: "center",
          padding: spacing[4],
          backgroundColor: colors.card,
          borderRadius: borderRadius.md,
          borderWidth: 1,
          borderColor: colors.border,
        } as ViewStyle,

        /** List item without background */
        transparent: {
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: spacing[3],
        } as ViewStyle,

        /** List item with divider style */
        divided: {
          flexDirection: "row",
          alignItems: "center",
          paddingVertical: spacing[3],
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        } as ViewStyle,

        /** Pressable list item */
        pressable: {
          flexDirection: "row",
          alignItems: "center",
          padding: spacing[4],
          backgroundColor: colors.card,
          borderRadius: borderRadius.md,
        } as ViewStyle,
      },

      // ========================================
      // Button Style Presets
      // ========================================
      actionButton: {
        /** Call/primary action button */
        call: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: spacing[2],
          paddingHorizontal: spacing[3],
          borderRadius: borderRadius.base,
          backgroundColor: colors.primary,
          gap: spacing[2],
        } as ViewStyle,

        /** Message/secondary action button */
        message: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: spacing[2],
          paddingHorizontal: spacing[3],
          borderRadius: borderRadius.base,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
          gap: spacing[2],
        } as ViewStyle,

        /** Icon-only action button */
        icon: {
          width: 44,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: borderRadius.full,
          backgroundColor: colors.surface,
        } as ViewStyle,
      },

      // ========================================
      // Input Field Presets
      // ========================================
      input: {
        /** Input field container */
        container: {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: spacing[4],
          height: 52,
          justifyContent: "center",
        } as ViewStyle,

        /** Input field with icon */
        withIcon: {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.surface,
          borderRadius: borderRadius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          paddingHorizontal: spacing[4],
          height: 52,
          gap: spacing[3],
        } as ViewStyle,

        /** Text area / multiline input */
        textArea: {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing[4],
          minHeight: 100,
          textAlignVertical: "top",
        } as ViewStyle,
      },

      // ========================================
      // Field Row Presets (for profile info, etc.)
      // ========================================
      fieldRow: {
        /** Base field row */
        base: {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.background,
          padding: spacing[3.5],
          borderRadius: borderRadius.md,
          gap: spacing[3],
          marginBottom: spacing[3],
        } as ViewStyle,

        /** Last field row (no margin) */
        last: {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.background,
          padding: spacing[3.5],
          borderRadius: borderRadius.md,
          gap: spacing[3],
          marginBottom: 0,
        } as ViewStyle,
      },

      // ========================================
      // Divider Presets
      // ========================================
      divider: {
        /** Horizontal divider */
        horizontal: {
          height: 1,
          backgroundColor: colors.border,
          marginVertical: spacing[1],
        } as ViewStyle,

        /** Divider with spacing */
        spaced: {
          height: 1,
          backgroundColor: colors.border,
          marginVertical: spacing[3],
        } as ViewStyle,
      },

      // ========================================
      // Badge/Status Presets
      // ========================================
      badge: {
        /** Base badge container */
        base: {
          paddingHorizontal: spacing[2],
          paddingVertical: spacing[1],
          borderRadius: borderRadius.full,
        } as ViewStyle,

        /** Small badge */
        small: {
          paddingHorizontal: spacing[1.5],
          paddingVertical: spacing[0.5],
          borderRadius: borderRadius.full,
        } as ViewStyle,
      },

      // ========================================
      // Empty State Presets
      // ========================================
      emptyState: {
        /** Empty state container */
        container: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: spacing[6],
        } as ViewStyle,

        /** Empty state title */
        title: {
          fontSize: fontSize.lg,
          fontWeight: fontWeight.semibold,
          color: colors.text,
          marginTop: spacing[4],
          textAlign: "center",
        } as TextStyle,

        /** Empty state description */
        description: {
          fontSize: fontSize.sm,
          color: colors.textSecondary,
          marginTop: spacing[2],
          textAlign: "center",
        } as TextStyle,
      },

      // ========================================
      // Modal Presets
      // ========================================
      modal: {
        /** Modal content container */
        content: {
          alignItems: "center",
          paddingVertical: spacing[3],
        } as ViewStyle,

        /** Modal icon wrapper */
        iconWrapper: {
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: spacing[4],
        } as ViewStyle,

        /** Modal title */
        title: {
          fontSize: fontSize.lg,
          fontWeight: fontWeight.semibold,
          color: colors.text,
          marginBottom: spacing[2],
          textAlign: "center",
        } as TextStyle,

        /** Modal message */
        message: {
          fontSize: fontSize.base,
          color: colors.textSecondary,
          textAlign: "center",
          marginBottom: spacing[6],
          lineHeight: fontSize.base * 1.5,
        } as TextStyle,

        /** Modal actions container */
        actions: {
          width: "100%",
          gap: spacing[2],
        } as ViewStyle,
      },

      // ========================================
      // Stat/Metric Presets
      // ========================================
      stat: {
        /** Stat box container */
        box: {
          flex: 1,
          alignItems: "center",
          paddingVertical: spacing[4],
          backgroundColor: colors.surface,
          borderRadius: borderRadius.md,
          borderWidth: 1,
          borderColor: colors.border,
        } as ViewStyle,

        /** Stat value */
        value: {
          fontSize: fontSize["2xl"],
          fontWeight: fontWeight.bold,
          color: colors.text,
        } as TextStyle,

        /** Stat label */
        label: {
          fontSize: fontSize.xs,
          marginTop: spacing[1],
          textAlign: "center",
          color: colors.textSecondary,
        } as TextStyle,
      },

      // ========================================
      // Settings Row Presets
      // ========================================
      settingsRow: {
        /** Settings row container */
        base: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingVertical: spacing[3],
        } as ViewStyle,

        /** Settings row left side */
        left: {
          flexDirection: "row",
          alignItems: "center",
          gap: spacing[3],
        } as ViewStyle,

        /** Settings row label */
        label: {
          fontSize: fontSize.base,
          color: colors.text,
        } as TextStyle,
      },
    }),
    [colors, shadows, spacing, borderRadius, fontSize, fontWeight]
  );
}

export type ComponentPresets = ReturnType<typeof useComponentPresets>;
