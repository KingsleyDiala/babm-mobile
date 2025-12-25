/**
 * Students Stack Layout
 * Provides swipe-back navigation for students screens
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function StudentsLayout() {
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
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
