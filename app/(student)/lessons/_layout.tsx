/**
 * Lessons Layout
 * Stack navigation for lessons list and detail screens with back gesture support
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
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
        },
        animation: "slide_from_right",
        gestureEnabled: true,
        gestureDirection: "horizontal",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: t("student.lessons.title"),
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: t("student.lessons.title"),
          gestureEnabled: true,
        }}
      />
    </Stack>
  );
}
