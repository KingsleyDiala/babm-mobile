/**
 * Student Layout
 * Stack navigator wrapping Tab navigation for student app
 *
 * Structure:
 * - AuthGuard with requiredRole="student" (protects all student routes)
 * - Stack (enables swipe-back gestures)
 *   - (tabs) - Tab navigator with 5 visible tabs
 *   - help - Stack screen with swipe-back
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { AuthGuard } from "@/components/ui";

export default function StudentLayout() {
  const { colors } = useTheme();

  return (
    <AuthGuard requiredRole="student">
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
        {/* Main tabs - no gesture (root of student section) */}
        <Stack.Screen
          name="(tabs)"
          options={{
            gestureEnabled: false,
          }}
        />

        {/* Stack screens with swipe-back enabled */}
        <Stack.Screen name="help" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="lessons" />
        <Stack.Screen name="requests-offers" />
        <Stack.Screen
          name="booking/index"
          options={{
            animation: "slide_from_bottom",
            gestureDirection: "vertical",
          }}
        />
      </Stack>
    </AuthGuard>
  );
}
