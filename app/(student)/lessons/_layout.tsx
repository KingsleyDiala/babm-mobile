/**
 * Lessons Stack Layout
 * Stack navigation for lesson detail screens with swipe-back gesture
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function LessonsLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
        },
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
      }}
    >
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
