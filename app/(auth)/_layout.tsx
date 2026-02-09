/**
 * Auth Layout
 * Stack navigation for authentication screens
 */

import { Stack } from "expo-router";
import { useStyles } from "@/styles";

export default function AuthLayout() {
  const { colors } = useStyles();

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
      <Stack.Screen name="login" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="verify-otp" />
      <Stack.Screen name="reset-password" />
      <Stack.Screen name="two-factor-verify" />
      <Stack.Screen name="two-factor-setup" />
    </Stack>
  );
}
