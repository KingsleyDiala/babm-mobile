/**
 * ToggleSwitch Component
 * Toggle switch for notification settings and other boolean preferences
 */

import { Switch, View, StyleSheet } from "react-native";
import { useIconColors } from "@/hooks/useIconColors";

interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID?: string;
  /** Accessibility label for screen readers */
  accessibilityLabel?: string;
}

export function ToggleSwitch({
  value,
  onValueChange,
  disabled = false,
  testID,
  accessibilityLabel,
}: ToggleSwitchProps) {
  const iconColors = useIconColors();

  return (
    <View style={styles.container}>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{
          false: iconColors.border,
          true: iconColors.primary,
        }}
        thumbColor={iconColors.white}
        ios_backgroundColor={iconColors.border}
        testID={testID}
        accessibilityRole="switch"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{
          checked: value,
          disabled: disabled,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
});
