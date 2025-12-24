/**
 * NotificationSettingItem Component
 * Setting row with title, description, and toggle
 */

import { View, Text } from "react-native";
import { useStyles } from "@/styles";
import { ToggleSwitch } from "./ToggleSwitch";

interface NotificationSettingItemProps {
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
}

export function NotificationSettingItem({
  title,
  description,
  value,
  onValueChange,
  disabled = false,
  testID,
}: NotificationSettingItemProps) {
  const { colors, spacing } = useStyles();

  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: spacing[4],
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: spacing[3],
      }}
      testID={testID}
    >
      <View style={{ flex: 1, gap: spacing[1] }}>
        <Text style={{ fontSize: 16, fontWeight: "600", color: colors.text }}>{title}</Text>
        <Text style={{ fontSize: 14, color: colors.textTertiary }}>{description}</Text>
      </View>
      <ToggleSwitch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        testID={testID ? `${testID}-toggle` : undefined}
      />
    </View>
  );
}
