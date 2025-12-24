/**
 * Requests Stack Layout
 * Provides swipe-back navigation for requests screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function RequestsLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
