/**
 * Vacation Requests Layout
 * Stack layout for the vacation requests management screen
 */

import { Stack } from "expo-router";

import { useNestedStackOptions } from "@/hooks";

/**
 * Layout wrapper for the Vacation Requests flow.
 * Uses the shared stack options hook for consistent navigation styling.
 */
export default function VacationRequestsLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack
      screenOptions={{
        ...screenOptions,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" />
    </Stack>
  );
}
