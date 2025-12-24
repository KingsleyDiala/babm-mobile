/**
 * Badge Component
 * Status badges and labels with various colors
 */

import React from "react";
import { View, Text, ViewStyle, TextStyle } from "react-native";
import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";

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
  const { colors, spacing, fontSize } = useStyles();

  const getVariantStyles = (): { backgroundColor: string; textColor: string } => {
    switch (variant) {
      case "primary":
        return {
          backgroundColor: colors.primary + "33", // 20% opacity
          textColor: colors.primary,
        };
      case "secondary":
        return {
          backgroundColor: colors.surface,
          textColor: colors.textSecondary,
        };
      case "success":
        return {
          backgroundColor: colors.success + "33", // 20% opacity
          textColor: colors.success,
        };
      case "warning":
        return {
          backgroundColor: colors.warning + "33", // 20% opacity
          textColor: colors.warning,
        };
      case "error":
        return {
          backgroundColor: colors.error + "33", // 20% opacity
          textColor: colors.error,
        };
      case "info":
        return {
          backgroundColor: colors.info + "33", // 20% opacity
          textColor: colors.info,
        };
      case "default":
      default:
        return {
          backgroundColor: colors.surface,
          textColor: colors.textSecondary,
        };
    }
  };

  const variantStyles = getVariantStyles();
  const isSmall = size === "sm";

  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          borderRadius: 9999,
          alignSelf: "flex-start",
          backgroundColor: variantStyles.backgroundColor,
          paddingVertical: isSmall ? 2 : spacing[1],
          paddingHorizontal: isSmall ? spacing[2] : spacing[3],
        },
        style,
      ]}
      testID={testID}
    >
      {icon && <View style={{ marginRight: spacing[1] }}>{icon}</View>}
      <Text
        style={[
          {
            fontWeight: "600",
            fontSize: isSmall ? 10 : fontSize.xs,
            color: variantStyles.textColor,
          },
          textStyle,
        ]}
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
