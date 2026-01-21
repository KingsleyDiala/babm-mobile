/**
 * Help-Support Layout (Instructor)
 * Stack navigation for help screen with back button support
 */

import { Stack } from "expo-router";
import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";

export default function HelpSupportLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerBackTitle: "",
        headerTintColor: colors.text,
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerShadowVisible: false,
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
          title: t("helpSupport.title"),
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="report-issue"
        options={{
          title: t("issueReport.title"),
          headerShown: false,
        }}
      />
    </Stack>
  );
}
