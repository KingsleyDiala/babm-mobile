/**
 * Admin Tabs Layout
 * Tab navigation for admin interface
 * Provides QR Scanner and Profile tabs
 */

import { View, StyleSheet } from "react-native";
import { Tabs } from "expo-router";
import { QrCode, User } from "lucide-react-native";

import { useAtomValue } from "jotai";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { BlurTabBar, FloatingTabBar, TabIcon } from "@/components/ui";
import { tabBarStyleAtom } from "@/store";

export default function AdminTabsLayout() {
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
            title: t("admin.navigation.scanner"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={QrCode}
                ioniconsName="qr-code"
                isFloating={isFloating}
                color={color}
                focused={focused}
                size={size}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t("admin.navigation.profile"),
            tabBarIcon: ({ color, focused, size }) => (
              <TabIcon
                lucideIcon={User}
                ioniconsName="person"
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
