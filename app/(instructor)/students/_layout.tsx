/**
 * Students Stack Layout (outside tabs)
 * Provides swipe-back navigation for student screens accessed from non-tab contexts
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function StudentsLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
