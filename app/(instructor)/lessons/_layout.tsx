/**
 * Lessons Stack Layout
 * Provides swipe-back navigation for lessons screens
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";

export default function LessonsLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: {
          color: colors.text,
        },
        headerShadowVisible: false,
        headerBackVisible: true,
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
        presentation: "card",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: t("instructor.lessons.title"),
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: t("instructor.lessons.details"),
        }}
      />
    </Stack>
  );
}
