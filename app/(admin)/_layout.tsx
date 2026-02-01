/**
 * Admin Layout
 * Wraps all admin screens with authentication guard
 * Only allows admin users to access
 */

import { Stack } from "expo-router";
import { AuthGuard } from "@/components/ui";
import { useNestedStackOptions } from "@/hooks";

export default function AdminLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <AuthGuard requiredRole="admin">
      <Stack screenOptions={screenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="qr-scanner" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen
          name="sign-documents/[token]"
          options={{ headerShown: false, presentation: "modal" }}
        />
      </Stack>
    </AuthGuard>
  );
}
