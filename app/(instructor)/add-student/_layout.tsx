/**
 * Add Student Layout
 * Stack layout for the add student screen with consistent navigation options
 */

import { Stack } from "expo-router";

import { useNestedStackOptions } from "@/hooks";

/**
 * Layout wrapper for the Add Student flow.
 * Uses the shared stack options hook for consistent navigation styling.
 */
export default function AddStudentLayout() {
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
