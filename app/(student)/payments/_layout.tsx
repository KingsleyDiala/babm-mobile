/**
 * Payments Layout
 * Stack navigator for student payment screens
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function PaymentsLayout() {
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
      <Stack.Screen name="index" />
      <Stack.Screen name="pay-invoice" />
      <Stack.Screen name="saved-cards" />
    </Stack>
  );
}
