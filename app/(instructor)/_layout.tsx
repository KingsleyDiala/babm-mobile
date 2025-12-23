/**
 * Instructor Layout
 * Tab navigation for instructor app
 */

import { Tabs } from "expo-router";
import { Home, Calendar, Users, MoreHorizontal } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { iconSizes, textStyles } from "@/theme";

export default function InstructorLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.secondary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingTop: 8,
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          ...textStyles.captionSmall,
          fontWeight: "500",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("navigation.home"),
          tabBarIcon: ({ color, size }) => <Home size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="schedule"
        options={{
          title: t("navigation.schedule"),
          tabBarIcon: ({ color, size }) => <Calendar size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="students"
        options={{
          title: t("navigation.students"),
          tabBarIcon: ({ color, size }) => <Users size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: t("navigation.more"),
          tabBarIcon: ({ color, size }) => <MoreHorizontal size={iconSizes.base} color={color} />,
        }}
      />
      {/* Hidden routes accessible via navigation */}
      <Tabs.Screen name="lessons" options={{ href: null }} />
      <Tabs.Screen name="requests" options={{ href: null }} />
      <Tabs.Screen name="availability" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
