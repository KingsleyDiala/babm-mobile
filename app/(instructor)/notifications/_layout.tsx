/**
 * Notifications Stack Layout
 */

import { Stack } from "expo-router";

import { useStyles } from "@/styles";

export default function NotificationsLayout() {
  const { colors } = useStyles();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
