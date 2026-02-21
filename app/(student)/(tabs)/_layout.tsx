/**
 * Student Tabs Layout
 * Tab navigation for the main student screens
 *
 * 5 visible tabs: Home, Lessons, Theory, Progress, More
 *
 * Note: The tab bar is positioned absolutely with blur effect.
 * Individual screens should use ScreenContainer with extraBottomPadding
 * to ensure content doesn't hide behind the tab bar.
 */

import { View, StyleSheet } from "react-native";
import { Tabs } from "expo-router";
import { Home, CalendarDays, BookOpen, TrendingUp, MoreHorizontal } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { BlurTabBar } from "@/components/ui";

export default function StudentTabsLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <View style={styles.container}>
      <Tabs
        tabBar={(props) => <BlurTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          // Make tab bar transparent so blur can show through
          tabBarStyle: {
            position: "absolute",
            backgroundColor: "transparent",
            borderTopWidth: 0,
            elevation: 0,
          },
          tabBarHideOnKeyboard: true,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("navigation.home"),
            tabBarIcon: ({ color, focused }) => (
              <Home size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
            ),
          }}
        />
        <Tabs.Screen
          name="lessons"
          options={{
            title: t("navigation.lessons"),
            tabBarIcon: ({ color, focused }) => (
              <CalendarDays size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
            ),
          }}
        />
        <Tabs.Screen
          name="theory"
          options={{
            title: t("navigation.theory"),
            tabBarIcon: ({ color, focused }) => (
              <BookOpen size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
            ),
          }}
        />
        <Tabs.Screen
          name="progress"
          options={{
            title: t("navigation.progress"),
            tabBarIcon: ({ color, focused }) => (
              <TrendingUp size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
            ),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: t("navigation.more"),
            tabBarIcon: ({ color, focused }) => (
              <MoreHorizontal size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
