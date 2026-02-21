/**
 * Profile Stack Layout
 * Provides swipe-back navigation for profile screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function ProfileLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
