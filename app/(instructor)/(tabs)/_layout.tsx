/**
 * Instructor Tabs Layout
 * Tab navigation for the main instructor screens
 *
 * 4 visible tabs: Home, Schedule, Students, More
 */

import { Tabs } from "expo-router";
import { Home, Calendar, Users, MoreHorizontal } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { iconSizes, textStyles } from "@/theme";

export default function InstructorTabsLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingTop: 8,
          paddingBottom: 28,
          height: 80,
        },
        tabBarLabelStyle: {
          ...textStyles.captionSmall,
          fontWeight: "500",
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginBottom: -4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("navigation.home"),
          tabBarIcon: ({ color }) => <Home size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: t("navigation.schedule"),
          tabBarIcon: ({ color }) => <Calendar size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          title: t("navigation.students"),
          tabBarIcon: ({ color }) => <Users size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t("navigation.more"),
          tabBarIcon: ({ color }) => <MoreHorizontal size={iconSizes.base} color={color} />,
        }}
      />
    </Tabs>
  );
}
