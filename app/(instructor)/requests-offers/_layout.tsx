/**
 * Requests & Offers Layout
 * Stack layout for the requests and offers management screens
 */

import { Stack } from "expo-router";

import { useNestedStackOptions } from "@/hooks";

/**
 * Layout wrapper for the Requests & Offers flow.
 * Uses the shared stack options hook for consistent navigation styling.
 */
export default function RequestsOffersLayout() {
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
