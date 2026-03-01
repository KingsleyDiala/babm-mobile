/**
 * Instructor Tabs Layout
 * Tab navigation for the main instructor screens
 * Uses frosted glass effect for Apple-style liquid design
 *
 * 5 visible tabs: Home, Schedule, Students, Theory, More
 *
 * Note: The tab bar is positioned absolutely with blur effect.
 * Individual screens should use ScreenContainer with extraBottomPadding
 * to ensure content doesn't hide behind the tab bar.
 */

import { View, StyleSheet } from "react-native";
import { Tabs } from "expo-router";
import { Home, Calendar, Users, BookOpen, MoreHorizontal } from "lucide-react-native";

import { useAtomValue } from "jotai";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { BlurTabBar, FloatingTabBar, TabIcon } from "@/components/ui";
import { tabBarStyleAtom } from "@/store";

export default function InstructorTabsLayout() {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const tabBarStyle = useAtomValue(tabBarStyleAtom);
  const isFloating = tabBarStyle === "floating";

  return (
    <View style={styles.container}>
      <Tabs
        tabBar={(props) => (isFloating ? <FloatingTabBar {...props} /> : <BlurTabBar {...props} />)}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarHideOnKeyboard: true,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t("navigation.home"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={Home}
                ioniconsName="home"
                isFloating={isFloating}
                color={color}
                focused={focused}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="schedule"
          options={{
            title: t("navigation.schedule"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={Calendar}
                ioniconsName="calendar"
                isFloating={isFloating}
                color={color}
                focused={focused}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="students"
          options={{
            title: t("navigation.students"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={Users}
                ioniconsName="people"
                isFloating={isFloating}
                color={color}
                focused={focused}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="theory"
          options={{
            title: t("navigation.theory"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={BookOpen}
                ioniconsName="book"
                isFloating={isFloating}
                color={color}
                focused={focused}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: t("navigation.more"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={MoreHorizontal}
                ioniconsName="ellipsis-horizontal"
                isFloating={isFloating}
                color={color}
                focused={focused}
                size={size}
              />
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
