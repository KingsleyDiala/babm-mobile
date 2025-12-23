/**
 * Student Layout
 * Tab navigation for student app
 */

import { Tabs } from "expo-router";
import { Home, Calendar, BookOpen, TrendingUp, User } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { iconSizes, textStyles } from "@/theme";

export default function StudentLayout() {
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
        name="booking"
        options={{
          title: t("navigation.booking"),
          tabBarIcon: ({ color, size }) => <Calendar size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="lessons"
        options={{
          title: t("navigation.lessons"),
          tabBarIcon: ({ color, size }) => <BookOpen size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t("navigation.progress"),
          tabBarIcon: ({ color, size }) => <TrendingUp size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("navigation.profile"),
          tabBarIcon: ({ color, size }) => <User size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="help"
        options={{
          href: null, // Hide from tab bar, accessible via navigation
        }}
      />
    </Tabs>
  );
}
