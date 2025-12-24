/**
 * More Screen - Quick access to additional instructor features
 */

import { View, Text, ScrollView, Switch } from "react-native";
import { useState, useRef } from "react";
import { router } from "expo-router";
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
  AlertTriangle,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import {
  Card,
  Avatar,
  Modal,
  LanguageSelector,
  Button,
  type LanguageSelectorRef,
} from "@/components/ui";
import { createThemedStyles, useThemeMode } from "@/styles";

export default function MoreScreen() {
  const styles = useScreenStyles();
  const { isDark, toggleTheme } = useThemeMode();
  const { t, locale, localeFlags } = useTranslation();
  const { user, logout, fullName } = useAuth();

  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const languageSelectorRef = useRef<LanguageSelectorRef>(null);

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  const handleLanguageDone = () => {
    languageSelectorRef.current?.applySelection();
    setShowLanguageModal(false);
  };

  const handleLanguageCancel = () => {
    languageSelectorRef.current?.resetSelection();
    setShowLanguageModal(false);
  };

  const menuItems = [
    {
      icon: Calendar,
      label: t("instructor.availability.title"),
      onPress: () => router.push("/(instructor)/availability"),
      colorKey: "success" as const,
    },
    {
      icon: Bell,
      label: t("instructor.requests.title"),
      onPress: () => router.push("/(instructor)/requests"),
      colorKey: "warning" as const,
    },
    {
      icon: Clock,
      label: t("instructor.lessons.title"),
      onPress: () => router.push("/(instructor)/lessons"),
      colorKey: "info" as const,
    },
    {
      icon: User,
      label: t("navigation.profile"),
      onPress: () => router.push("/(instructor)/profile"),
      colorKey: "primary" as const,
    },
    {
      icon: Settings,
      label: t("instructor.settings.title"),
      onPress: () => router.push("/(instructor)/settings"),
      colorKey: "textSecondary" as const,
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{t("navigation.more")}</Text>
        </View>

        {/* User Card */}
        <Card padding="lg">
          <View style={styles.userCard}>
            <Avatar source={user?.profileImage} name={fullName} size="xl" />
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{fullName}</Text>
              <Text style={styles.userRole}>{t("userType.instructor")}</Text>
            </View>
          </View>
        </Card>

        <View style={styles.spacer} />

        {/* Menu Items */}
        <View style={styles.menuSection}>
          {menuItems.map((item) => (
            <View key={item.label} style={styles.menuItemWrapper}>
              <Card padding="base" onPress={item.onPress}>
                <View style={styles.menuItem}>
                  <View style={styles.menuItemLeft}>
                    <View
                      style={[
                        styles.menuIcon,
                        { backgroundColor: styles[`${item.colorKey}Bg`]?.backgroundColor },
                      ]}
                    >
                      <item.icon size={20} color={styles[item.colorKey]?.color} />
                    </View>
                    <Text style={styles.menuLabel}>{item.label}</Text>
                  </View>
                  <ChevronRight size={20} color={styles.textSecondary.color} />
                </View>
              </Card>
            </View>
          ))}
        </View>

        {/* Settings Section */}
        <View style={styles.settingsSection}>
          <Text style={styles.settingsTitle}>{t("instructor.settings.title")}</Text>

          {/* Language Selector */}
          <View style={styles.settingItem}>
            <Card padding="base" onPress={() => setShowLanguageModal(true)}>
              <View style={styles.menuItem}>
                <View style={styles.menuItemLeft}>
                  <View style={[styles.menuIcon, styles.infoBg]}>
                    <Globe size={20} color={styles.info.color} />
                  </View>
                  <Text style={styles.menuLabel}>{t("student.profile.language")}</Text>
                </View>
                <View style={styles.languageValue}>
                  <Text style={styles.textSecondaryText}>
                    {localeFlags[locale]} {locale.toUpperCase()}
                  </Text>
                  <ChevronRight size={20} color={styles.textSecondary.color} />
                </View>
              </View>
            </Card>
          </View>

          {/* Dark Mode Toggle */}
          <View style={styles.settingItem}>
            <Card padding="base">
              <View style={styles.menuItem}>
                <View style={styles.menuItemLeft}>
                  <View style={[styles.menuIcon, styles.warningBg]}>
                    <Moon size={20} color={styles.warning.color} />
                  </View>
                  <Text style={styles.menuLabel}>{t("student.profile.darkMode")}</Text>
                </View>
                <Switch
                  value={isDark}
                  onValueChange={toggleTheme}
                  trackColor={{ false: styles.border.borderColor, true: styles.primary.color }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </Card>
          </View>
        </View>

        {/* Logout Button */}
        <Button
          title={t("auth.logout")}
          variant="outline"
          onPress={() => setShowLogoutConfirm(true)}
          leftIcon={<LogOut size={20} color={styles.error.color} />}
          fullWidth
          textStyle={styles.error}
        />
      </ScrollView>

      {/* Language Selection Modal */}
      <Modal
        visible={showLanguageModal}
        onClose={handleLanguageCancel}
        title={t("student.profile.language")}
      >
        <LanguageSelector ref={languageSelectorRef} />
        <View style={styles.modalActions}>
          <Button title={t("common.done")} onPress={handleLanguageDone} fullWidth />
        </View>
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title=""
        size="sm"
      >
        <View style={styles.logoutModal}>
          {/* Warning Icon */}
          <View style={[styles.logoutIcon, styles.errorBg]}>
            <AlertTriangle size={32} color={styles.error.color} />
          </View>

          {/* Title */}
          <Text style={styles.logoutTitle}>{t("auth.logout")}</Text>

          {/* Message */}
          <Text style={styles.logoutMessage}>{t("auth.logoutConfirmMessage")}</Text>

          {/* Buttons */}
          <View style={styles.logoutButtons}>
            <Button title={t("auth.logout")} variant="danger" onPress={handleLogout} fullWidth />
            <Button
              title={t("common.cancel")}
              variant="outline"
              onPress={() => setShowLogoutConfirm(false)}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
  },
  userInfo: {
    marginLeft: 16,
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
  },
  userRole: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: 2,
    color: colors.primary,
  },
  spacer: {
    height: 32,
  },
  menuSection: {
    marginBottom: 32,
  },
  menuItemWrapper: {
    marginBottom: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  menuLabel: {
    fontSize: 16,
    color: colors.text,
  },
  settingsSection: {
    marginBottom: 32,
  },
  settingsTitle: {
    fontSize: 12,
    textTransform: "uppercase",
    marginBottom: 16,
    color: colors.textSecondary,
  },
  settingItem: {
    marginBottom: 8,
  },
  languageValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  modalActions: {
    marginTop: 32,
  },
  logoutModal: {
    alignItems: "center",
    paddingVertical: 12,
  },
  logoutIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  logoutTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 8,
    textAlign: "center",
    color: colors.text,
  },
  logoutMessage: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 24,
    color: colors.textSecondary,
  },
  logoutButtons: {
    flexDirection: "column",
    gap: 8,
    width: "100%",
  },
  // Color styles
  primary: {
    color: colors.primary,
  },
  success: {
    color: colors.success,
  },
  warning: {
    color: colors.warning,
  },
  error: {
    color: colors.error,
  },
  info: {
    color: colors.info,
  },
  textSecondary: {
    color: colors.textSecondary,
  },
  textSecondaryText: {
    color: colors.textSecondary,
  },
  border: {
    borderColor: colors.border,
  },
  primaryBg: {
    backgroundColor: colors.primary + "15",
  },
  successBg: {
    backgroundColor: colors.success + "15",
  },
  warningBg: {
    backgroundColor: colors.warning + "15",
  },
  errorBg: {
    backgroundColor: colors.error + "15",
  },
  infoBg: {
    backgroundColor: colors.info + "15",
  },
  textSecondaryBg: {
    backgroundColor: colors.textSecondary + "15",
  },
}));
