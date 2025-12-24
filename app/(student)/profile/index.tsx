/**
 * Student Profile Screen
 * Personal info, settings, and language selection
 */

import { View, Text, ScrollView, Switch, RefreshControl } from "react-native";
import { useState, useRef, useCallback } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  User,
  FileText,
  Bell,
  Lock,
  HelpCircle,
  Globe,
  Moon,
  ChevronRight,
  LogOut,
  AlertTriangle,
} from "lucide-react-native";

import { useStyles, useThemeMode } from "@/styles";
import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import {
  Card,
  Avatar,
  Modal,
  LanguageSelector,
  Button,
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  type LanguageSelectorRef,
} from "@/components/ui";
import { iconSizes } from "@/theme";

export default function StudentProfile() {
  const { isDark, toggleTheme } = useThemeMode();
  const { colors } = useStyles();
  const { t, locale, localeFlags } = useTranslation();
  const { logout } = useAuth();
  const { profile, isLoading, isRefetching, refetch, fullName } = useStudentProfile();

  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
    setTimeout(() => setRefreshing(false), 1000);
  }, [refetch]);

  const menuItems = [
    {
      icon: User,
      label: t("student.profile.personalInfo"),
      onPress: () => router.push("/(student)/profile/personal-info"),
    },
    {
      icon: FileText,
      label: t("student.profile.documents"),
      onPress: () => router.push("/(student)/profile/documents"),
    },
    {
      icon: Bell,
      label: t("student.profile.notifications"),
      onPress: () => router.push("/(student)/profile/notifications"),
    },
    {
      icon: Lock,
      label: t("student.profile.changePassword"),
      onPress: () => router.push("/(student)/profile/change-password"),
    },
    {
      icon: HelpCircle,
      label: t("student.profile.help"),
      onPress: () => router.push("/(student)/help"),
    },
  ];

  // Determine if we're in initial loading state (no cached data)
  const isInitialLoading = isLoading && !profile;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing || isRefetching} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text }}>
            {t("student.profile.title")}
          </Text>
        </View>

        {/* User Card */}
        <Card style={{ flexDirection: "row", alignItems: "center", marginBottom: 24 }} padding="lg">
          {isInitialLoading ? (
            <>
              <SkeletonAvatar size={64} />
              <View style={{ marginLeft: 16, flex: 1 }}>
                <SkeletonText width={140} height={20} style={{ marginBottom: 8 }} />
                <SkeletonText width={180} height={14} />
              </View>
            </>
          ) : (
            <>
              <Avatar source={profile?.image?.url} name={fullName} size="xl" />
              <View style={{ marginLeft: 16, flex: 1 }}>
                <Text style={{ fontSize: 20, fontWeight: "600", color: colors.text }}>
                  {fullName || "—"}
                </Text>
                <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2 }}>
                  {profile?.email || "—"}
                </Text>
                {profile?.telephone && (
                  <Text style={{ fontSize: 13, color: colors.textTertiary, marginTop: 2 }}>
                    {profile.telephone}
                  </Text>
                )}
              </View>
            </>
          )}
        </Card>

        {/* Menu Items */}
        <View style={{ marginBottom: 24 }}>
          {isInitialLoading
            ? // Skeleton menu items
              Array.from({ length: 5 }).map((_, index) => (
                <Card
                  key={index}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                  padding="base"
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Skeleton width={40} height={40} borderRadius={8} />
                    <SkeletonText width={140} height={16} style={{ marginLeft: 12 }} />
                  </View>
                  <Skeleton width={20} height={20} borderRadius={4} />
                </Card>
              ))
            : menuItems.map((item) => (
                <Card
                  key={item.label}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                  padding="base"
                  onPress={item.onPress}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 8,
                        alignItems: "center",
                        justifyContent: "center",
                        marginRight: 12,
                        backgroundColor: colors.primary + "15",
                      }}
                    >
                      <item.icon size={iconSizes.md} color={colors.primary} />
                    </View>
                    <Text style={{ fontSize: 16, color: colors.text }}>{item.label}</Text>
                  </View>
                  <ChevronRight size={iconSizes.md} color={colors.textSecondary} />
                </Card>
              ))}
        </View>

        {/* Settings Section */}
        <View style={{ marginBottom: 24 }}>
          <Text
            style={{
              fontSize: 12,
              textTransform: "uppercase",
              fontWeight: "600",
              color: colors.textSecondary,
              marginBottom: 12,
            }}
          >
            {t("instructor.settings.title")}
          </Text>

          {/* Language Selector */}
          <Card
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
            padding="base"
            onPress={() => setShowLanguageModal(true)}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                  backgroundColor: colors.info + "15",
                }}
              >
                <Globe size={iconSizes.md} color={colors.info} />
              </View>
              <Text style={{ fontSize: 16, color: colors.text }}>
                {t("student.profile.language")}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={{ fontSize: 14, color: colors.textSecondary, marginRight: 4 }}>
                {localeFlags[locale]} {locale.toUpperCase()}
              </Text>
              <ChevronRight size={iconSizes.md} color={colors.textSecondary} />
            </View>
          </Card>

          {/* Dark Mode Toggle */}
          <Card
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
            }}
            padding="base"
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  alignItems: "center",
                  justifyContent: "center",
                  marginRight: 12,
                  backgroundColor: colors.warning + "15",
                }}
              >
                <Moon size={iconSizes.md} color={colors.warning} />
              </View>
              <Text style={{ fontSize: 16, color: colors.text }}>
                {t("student.profile.darkMode")}
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFFFFF"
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
          style={{ borderColor: "#E74C3C" }}
          textStyle={{ color: colors.error }}
        />
      </ScrollView>

      {/* Language Selection Modal */}
      <Modal
        visible={showLanguageModal}
        onClose={handleLanguageCancel}
        title={t("student.profile.language")}
      >
        <LanguageSelector ref={languageSelectorRef} />
        <Button
          title={t("common.done")}
          onPress={handleLanguageDone}
          fullWidth
          style={{ marginTop: 24 }}
        />
      </Modal>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title=""
        size="sm"
      >
        <View style={{ alignItems: "center", paddingVertical: 12 }}>
          {/* Warning Icon */}
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 9999,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 20,
              backgroundColor: colors.error + "15",
            }}
          >
            <AlertTriangle size={32} color={colors.error} />
          </View>

          {/* Title */}
          <Text
            style={{
              fontSize: 20,
              fontWeight: "700",
              color: colors.text,
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            {t("auth.logout")}
          </Text>

          {/* Message */}
          <Text
            style={{
              fontSize: 16,
              color: colors.textSecondary,
              textAlign: "center",
              marginBottom: 24,
              lineHeight: 22,
            }}
          >
            {t("auth.logoutConfirmMessage")}
          </Text>

          {/* Buttons */}
          <View style={{ flexDirection: "column", gap: 8, width: "100%" }}>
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
