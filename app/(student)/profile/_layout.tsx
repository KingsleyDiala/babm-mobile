/**
 * Profile Stack Layout
 * Stack navigation for profile sub-screens with swipe-back gesture
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";

export default function ProfileLayout() {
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
      <Stack.Screen name="personal-info" />
      <Stack.Screen name="documents" />
      <Stack.Screen name="invoices" />
      <Stack.Screen name="payment-methods" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="change-password" />
    </Stack>
  );
}
