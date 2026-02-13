/**
 * Lessons Stack Layout
 * Provides swipe-back navigation for lessons screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function LessonsLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="new" />
      <Stack.Screen name="[id]" />
      <Stack.Screen name="attendance" />
    </Stack>
  );
}
