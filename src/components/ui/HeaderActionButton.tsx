/**
 * HeaderActionButton
 * Reusable circular button matching the BlurredHeaderScreen back button style.
 * Use for header action buttons (More, Edit, Settings, etc.)
 */

import { Pressable, useColorScheme } from "react-native";
import * as Haptics from "expo-haptics";

interface HeaderActionButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
}

export function HeaderActionButton({ icon, onPress }: HeaderActionButtonProps) {
  const colorScheme = useColorScheme();

  return (
    <Pressable
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colorScheme === "dark" ? "rgba(255,255,255,0.18)" : "#FFFFFF",
      }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      {icon}
    </Pressable>
  );
}
