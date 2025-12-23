/**
 * Badge Component
 * Status badges and labels with various colors
 */

import React from "react";
import { View, Text, StyleSheet, ViewStyle, TextStyle } from "react-native";
import { useTheme } from "@/hooks/useTheme";
import { spacing, borderRadius, textStyles } from "@/theme";

type BadgeVariant = "default" | "primary" | "secondary" | "success" | "warning" | "error" | "info";

type BadgeSize = "sm" | "md";

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  testID?: string;
}

export function Badge({
  label,
  variant = "default",
  size = "md",
  icon,
  style,
  textStyle,
  testID,
}: BadgeProps) {
  const { colors } = useTheme();

  const getVariantStyles = (): { bg: string; text: string } => {
    switch (variant) {
      case "primary":
        return {
          bg: colors.primary + "20",
          text: colors.primary,
        };
      case "secondary":
        return {
          bg: colors.secondary + "20",
          text: colors.secondary,
        };
      case "success":
        return {
          bg: colors.success + "20",
          text: colors.success,
        };
      case "warning":
        return {
          bg: colors.warning + "20",
          text: colors.warning,
        };
      case "error":
        return {
          bg: colors.error + "20",
          text: colors.error,
        };
      case "info":
        return {
          bg: colors.info + "20",
          text: colors.info,
        };
      case "default":
      default:
        return {
          bg: colors.surface,
          text: colors.textSecondary,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const isSmall = size === "sm";

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: variantStyles.bg,
          paddingVertical: isSmall ? spacing["2xs"] : spacing.xs,
          paddingHorizontal: isSmall ? spacing.sm : spacing.md,
        },
        style,
      ]}
      testID={testID}
    >
      {icon && <View style={styles.icon}>{icon}</View>}
      <Text
        style={[isSmall ? styles.textSmall : styles.text, { color: variantStyles.text }, textStyle]}
      >
        {label}
      </Text>
    </View>
  );
}

/**
 * Status Badge - Helper for common status values
 */
interface StatusBadgeProps {
  status:
    | "pending"
    | "confirmed"
    | "completed"
    | "cancelled"
    | "rejected"
    | "available"
    | "blocked"
    | "expired"
    | "approved";
  size?: BadgeSize;
  style?: ViewStyle;
  testID?: string;
}

const statusConfig: Record<
  StatusBadgeProps["status"],
  { variant: BadgeVariant; labelKey: string }
> = {
  pending: { variant: "warning", labelKey: "status.pending" },
  confirmed: { variant: "success", labelKey: "status.confirmed" },
  completed: { variant: "info", labelKey: "status.completed" },
  cancelled: { variant: "error", labelKey: "status.cancelled" },
  rejected: { variant: "error", labelKey: "status.rejected" },
  available: { variant: "success", labelKey: "status.available" },
  blocked: { variant: "error", labelKey: "status.blocked" },
  expired: { variant: "default", labelKey: "status.expired" },
  approved: { variant: "success", labelKey: "status.approved" },
};

export function StatusBadge({ status, size, style, testID }: StatusBadgeProps) {
  const { useTranslation } = require("@/i18n");
  const { t } = useTranslation();
  const config = statusConfig[status];

  return (
    <Badge
      label={t(config.labelKey)}
      variant={config.variant}
      size={size}
      style={style}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: borderRadius.full,
    alignSelf: "flex-start",
  },
  icon: {
    marginRight: spacing.xs,
  },
  text: {
    ...textStyles.labelSmall,
    fontWeight: "600",
  },
  textSmall: {
    ...textStyles.captionSmall,
    fontWeight: "600",
  },
});
