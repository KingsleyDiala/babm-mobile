/**
 * Security Settings Layout for Students
 * Stack navigator for security-related screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function SecurityLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="change-password" />
      <Stack.Screen name="password-success" />
      <Stack.Screen name="sessions" />
      <Stack.Screen name="data-retention-info" />
      <Stack.Screen name="two-factor" />
    </Stack>
  );
}
