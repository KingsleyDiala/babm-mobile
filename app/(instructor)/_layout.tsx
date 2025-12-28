/**
 * Instructor Layout
 * Stack navigator wrapping Tab navigation for instructor app
 *
 * Structure:
 * - AuthGuard with requiredRole="instructor" (protects all instructor routes)
 * - Stack (enables swipe-back gestures)
 *   - (tabs) - Tab navigator with 4 visible tabs
 *   - profile, settings, lessons, etc. - Stack screens with swipe-back
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";

export default function InstructorLayout() {
  const { colors } = useTheme();

  return (
    <AuthGuard requiredRole="instructor">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
          animation: "slide_from_right",
          gestureEnabled: true,
          gestureDirection: "horizontal",
        }}
      >
        {/* Main tabs - no gesture (root of instructor section) */}
        <Stack.Screen
          name="(tabs)"
          options={{
            gestureEnabled: false,
          }}
        />

        {/* Stack screens with swipe-back enabled */}
        <Stack.Screen name="profile" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="lessons" />
        <Stack.Screen name="requests" />
        <Stack.Screen name="availability" />
        <Stack.Screen name="notifications" />
      </Stack>
    </AuthGuard>
  );
}
