/**
 * PasswordRequirement Component
 * Single line showing a password requirement with check/circle indicator
 */

import { View, Text, StyleSheet } from "react-native";
import { useIconColors } from "@/hooks/useIconColors";
import { useStyles } from "@/styles";
import { iconSizes } from "@/theme";
import { CheckCircle, Circle } from "lucide-react-native";

interface PasswordRequirementProps {
  label: string;
  isMet: boolean;
}

export function PasswordRequirement({ label, isMet }: PasswordRequirementProps) {
  const iconColors = useIconColors();
  const { colors } = useStyles();

  return (
    <View style={styles.container}>
      {isMet ? (
        <CheckCircle size={iconSizes.sm} color={iconColors.success} strokeWidth={2} />
      ) : (
        <Circle size={iconSizes.sm} color={iconColors.textTertiary} strokeWidth={2} />
      )}
      <Text style={[styles.text, { color: isMet ? colors.text : colors.textTertiary }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  text: {
    fontSize: 14,
    flex: 1,
  },
});
