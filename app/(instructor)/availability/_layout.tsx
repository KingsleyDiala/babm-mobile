/**
 * Availability Stack Layout
 * Provides swipe-back navigation for availability screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function AvailabilityLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="overrides" />
    </Stack>
  );
}
