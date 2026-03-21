/**
 * ADK Stack Layout (Instructor)
 * Provides swipe-back navigation for ADK screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function AdkLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="rating" />
      <Stack.Screen name="[studentId]" />
    </Stack>
  );
}
