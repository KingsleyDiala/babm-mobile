/**
 * Two-Factor Authentication Layout (Instructor)
 * Stack navigator for 2FA setup and management screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function TwoFactorLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="setup" />
      <Stack.Screen name="backup-codes" />
    </Stack>
  );
}
