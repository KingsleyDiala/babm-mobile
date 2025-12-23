/**
 * More Screen - Quick access to additional instructor features
 */

import { View, Text, StyleSheet, ScrollView, Switch } from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { useAtomValue, useSetAtom } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Calendar,
  Bell,
  Settings,
  User,
  Clock,
  Globe,
  Moon,
  LogOut,
  ChevronRight,
} from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { authUserAtom, clearAuthAtom } from "@/store";
import { Card, Avatar, Modal, LanguageSelector, Button } from "@/components/ui";
import { spacing, textStyles, iconSizes, borderRadius } from "@/theme";

export default function MoreScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { t, locale, localeFlags } = useTranslation();
  const user = useAtomValue(authUserAtom);
  const clearAuth = useSetAtom(clearAuthAtom);

  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogout = () => {
    clearAuth();
    router.replace("/");
  };

  const menuItems = [
    {
      icon: Calendar,
      label: t("instructor.availability.title"),
      onPress: () => router.push("/(instructor)/availability"),
      color: colors.success,
    },
    {
      icon: Bell,
      label: t("instructor.requests.title"),
      onPress: () => router.push("/(instructor)/requests"),
      color: colors.warning,
    },
    {
      icon: Clock,
      label: t("instructor.lessons.title"),
      onPress: () => router.push("/(instructor)/lessons"),
      color: colors.info,
    },
    {
      icon: User,
      label: t("navigation.profile"),
      onPress: () => router.push("/(instructor)/profile"),
      color: colors.primary,
    },
    {
      icon: Settings,
      label: t("instructor.settings.title"),
      onPress: () => router.push("/(instructor)/settings"),
      color: colors.textSecondary,
    },
  ];

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>{t("navigation.more")}</Text>
        </View>

        {/* User Card */}
        <Card style={styles.userCard} padding="lg">
          <Avatar
            source={user?.profileImage}
            name={`${user?.firstName} ${user?.lastName}`}
            size="xl"
          />
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={[styles.userRole, { color: colors.secondary }]}>
              {t("userType.instructor")}
            </Text>
          </View>
        </Card>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          {menuItems.map((item) => (
            <Card key={item.label} style={styles.menuItem} padding="base" onPress={item.onPress}>
              <View style={styles.menuItemContent}>
                <View style={[styles.menuIconContainer, { backgroundColor: item.color + "15" }]}>
                  <item.icon size={iconSizes.md} color={item.color} />
                </View>
                <Text style={[styles.menuLabel, { color: colors.text }]}>{item.label}</Text>
              </View>
              <ChevronRight size={iconSizes.md} color={colors.textSecondary} />
            </Card>
          ))}
        </View>

        {/* Settings Section */}
        <View style={styles.settingsSection}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            {t("instructor.settings.title")}
          </Text>

          {/* Language Selector */}
          <Card style={styles.menuItem} padding="base" onPress={() => setShowLanguageModal(true)}>
            <View style={styles.menuItemContent}>
              <View style={[styles.menuIconContainer, { backgroundColor: colors.info + "15" }]}>
                <Globe size={iconSizes.md} color={colors.info} />
              </View>
              <Text style={[styles.menuLabel, { color: colors.text }]}>
                {t("student.profile.language")}
              </Text>
            </View>
            <View style={styles.settingValue}>
              <Text style={[styles.settingValueText, { color: colors.textSecondary }]}>
                {localeFlags[locale]} {locale.toUpperCase()}
              </Text>
              <ChevronRight size={iconSizes.md} color={colors.textSecondary} />
            </View>
          </Card>

          {/* Dark Mode Toggle */}
          <Card style={styles.menuItem} padding="base">
            <View style={styles.menuItemContent}>
              <View style={[styles.menuIconContainer, { backgroundColor: colors.warning + "15" }]}>
                <Moon size={iconSizes.md} color={colors.warning} />
              </View>
              <Text style={[styles.menuLabel, { color: colors.text }]}>
                {t("student.profile.darkMode")}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.secondary }}
              thumbColor={colors.common.white}
            />
          </Card>
        </View>

        {/* Logout Button */}
        <Button
          title={t("auth.logout")}
          variant="outline"
          onPress={() => setShowLogoutConfirm(true)}
          leftIcon={<LogOut size={iconSizes.md} color={colors.error} />}
          fullWidth
          style={styles.logoutButton}
          textStyle={{ color: colors.error }}
        />
      </ScrollView>

      {/* Language Selection Modal */}
      <Modal
        visible={showLanguageModal}
        onClose={() => setShowLanguageModal(false)}
        title={t("student.profile.language")}
      >
        <LanguageSelector showSystemOption />
        <Button
          title={t("common.done")}
          onPress={() => setShowLanguageModal(false)}
          fullWidth
          style={styles.modalButton}
        />
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title={t("auth.logout")}
        size="sm"
      >
        <Text style={[styles.confirmText, { color: colors.text }]}>{t("auth.logout")}?</Text>
        <View style={styles.confirmButtons}>
          <Button
            title={t("common.cancel")}
            variant="outline"
            onPress={() => setShowLogoutConfirm(false)}
            style={styles.confirmButton}
          />
          <Button
            title={t("auth.logout")}
            variant="danger"
            onPress={handleLogout}
            style={styles.confirmButton}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing["3xl"],
  },
  header: {
    marginBottom: spacing.xl,
  },
  title: {
    ...textStyles.h3,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  userInfo: {
    marginLeft: spacing.base,
    flex: 1,
  },
  userName: {
    ...textStyles.h5,
  },
  userRole: {
    ...textStyles.bodySmall,
    marginTop: spacing["2xs"],
    fontWeight: "500",
  },
  menuSection: {
    marginBottom: spacing.xl,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  menuItemContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  menuLabel: {
    ...textStyles.body,
  },
  settingsSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...textStyles.labelSmall,
    textTransform: "uppercase",
    marginBottom: spacing.md,
  },
  settingValue: {
    flexDirection: "row",
    alignItems: "center",
  },
  settingValueText: {
    ...textStyles.bodySmall,
    marginRight: spacing.xs,
  },
  logoutButton: {
    borderColor: "#E74C3C",
  },
  modalButton: {
    marginTop: spacing.xl,
  },
  confirmText: {
    ...textStyles.body,
    textAlign: "center",
    marginBottom: spacing.xl,
  },
  confirmButtons: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  confirmButton: {
    flex: 1,
  },
});
