/**
 * Student Layout
 * Tab navigation for student app
 *
 * 5 visible tabs: Home, Booking, Lessons, Progress, Profile
 * Help screen is hidden from tab bar but accessible via navigation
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
        name="booking"
        options={{
          title: t("navigation.booking"),
          tabBarIcon: ({ color }) => <Calendar size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="lessons"
        options={{
          title: t("navigation.lessons"),
          tabBarIcon: ({ color }) => <BookOpen size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t("navigation.progress"),
          tabBarIcon: ({ color }) => <TrendingUp size={iconSizes.base} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("navigation.profile"),
          tabBarIcon: ({ color }) => <User size={iconSizes.base} color={color} />,
        }}
      />
      {/* Hidden screens */}
      <Tabs.Screen
        name="help"
        options={{
          href: null,
          tabBarStyle: { display: "none" },
        }}
      />
    </Tabs>
  );
}
