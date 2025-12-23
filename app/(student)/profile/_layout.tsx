/**
 * Profile Layout
 * Stack navigation for profile screens with back gesture support
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";

export default function ProfileLayout() {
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
          title: t("student.profile.title"),
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="personal-info"
        options={{
          title: t("student.profile.personalInfo"),
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="documents"
        options={{
          title: t("student.profile.documents"),
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          title: t("student.profile.notifications"),
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="change-password"
        options={{
          title: t("student.profile.changePassword"),
          gestureEnabled: true,
        }}
      />
    </Stack>
  );
}
