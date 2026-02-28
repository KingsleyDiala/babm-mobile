/**
 * Settings Stack Layout
 * Provides swipe-back navigation for settings screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function SettingsLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="security" />
      <Stack.Screen name="booking" />
    </Stack>
  );
}
