/**
 * Admin Profile Screen
 * Profile and settings for admin users
 * Matches the pattern from student/instructor more screens
 */

import { View, Text, Pressable, ScrollView, Animated, ActivityIndicator } from "react-native";
import { useState, useEffect, useRef, useCallback } from "react";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Settings, LogOut, ChevronRight, AlertTriangle, Camera } from "lucide-react-native";
import Constants from "expo-constants";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { updateUserProfileImage } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";
import { Avatar, BottomSheet, Button, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";

export default function AdminProfileScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { user, logout, fullName, setUser } = useAuth();

  // Feedback hook
  const { showError, showWarning, FeedbackModalComponent } = useFeedback();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Image upload state
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Handle image picker and upload
  const handlePickImage = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!user?.entityId) return;

    // Request permissions
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      showWarning({
        title: t("common.permissionRequired"),
        message: t("admin.profile.galleryPermissionMessage"),
      });
      return;
    }

    // Launch image picker with cropping (aspect ratio 1:1 for square profile image)
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];

    // Check file size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (asset.fileSize && asset.fileSize > MAX_SIZE) {
      showError({
        title: t("common.error"),
        message: t("admin.profile.imageTooLarge"),
      });
      return;
    }

    // Prepare file data
    const fileName = asset.uri.split("/").pop() || "profile.jpg";
    const fileType = asset.mimeType || "image/jpeg";

    try {
      setIsUploadingImage(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const updatedUser = (await updateUserProfileImage(user.entityId, {
        uri: asset.uri,
        name: fileName,
        type: fileType,
      })) as { image?: { url?: string } };

      // Update auth user with new profile image
      if (user && updatedUser?.image?.url) {
        setUser({ ...user, profileImage: updatedUser.image.url });
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Image upload failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("admin.profile.imageUploadFailed"),
      });
    } finally {
      setIsUploadingImage(false);
    }
  }, [user, t, setUser, showWarning, showError]);

  // Animation values for entry animation
  const headerAnim = useRef(new Animated.Value(0)).current;
  const profileAnim = useRef(new Animated.Value(0)).current;
  const settingsAnim = useRef(new Animated.Value(0)).current;
  const logoutAnim = useRef(new Animated.Value(0)).current;

  // Run entrance animations with bottom-to-top slide
  useEffect(() => {
    const animations = [headerAnim, profileAnim, settingsAnim, logoutAnim];

    const createSlideIn = (anim: Animated.Value, delay: number) => {
      return Animated.timing(anim, {
        toValue: 1,
        duration: 300,
        delay,
        useNativeDriver: true,
      });
    };

    Animated.parallel(animations.map((anim, index) => createSlideIn(anim, index * 50))).start();
  }, [headerAnim, profileAnim, settingsAnim, logoutAnim]);

  // Helper to create animated style with translateY
  const getAnimatedStyle = (anim: Animated.Value) => ({
    opacity: anim,
    transform: [
      {
        translateY: anim.interpolate({
          inputRange: [0, 1],
          outputRange: [30, 0],
        }),
      },
    ],
  });

  // Get display name - use fullName or fall back to email prefix
  const displayName = fullName && fullName.trim() ? fullName : user?.email?.split("@")[0] || "";

  const handleLogout = useCallback(async () => {
    setShowLogoutConfirm(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      // Reset in case logout fails and component doesn't unmount
      setIsLoggingOut(false);
    }
  }, [logout]);

  const handleSettings = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(admin)/settings");
  };

  // Get app version
  const appVersion = Constants.expoConfig?.version || "1.0.0";

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Header */}
        <Animated.View style={[styles.header, getAnimatedStyle(headerAnim)]}>
          <Text style={styles.title}>{t("admin.profile.title")}</Text>
        </Animated.View>

        {/* Profile Card */}
        <Animated.View style={[styles.profileCard, getAnimatedStyle(profileAnim)]}>
          <View style={styles.avatarContainer}>
            <Avatar source={user?.profileImage} name={displayName} size="xl" />
            <Pressable
              style={[styles.cameraButton, isUploadingImage && styles.cameraButtonDisabled]}
              onPress={handlePickImage}
              disabled={isUploadingImage}
            >
              {isUploadingImage ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Camera size={14} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{displayName || "—"}</Text>
            <Text style={styles.profileEmail}>{user?.email || "—"}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{t("admin.profile.adminRole")}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Settings Section */}
        <Animated.View style={[styles.menuSection, getAnimatedStyle(settingsAnim)]}>
          <Text style={styles.sectionTitle}>{t("admin.profile.settings")}</Text>
          <View style={styles.menuCard}>
            <Pressable
              style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
              onPress={handleSettings}
            >
              <IconBackground size="medium" color={colors.primary} opacity={15}>
                <Settings size={20} color={colors.primary} />
              </IconBackground>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{t("admin.profile.appSettings")}</Text>
                <Text style={styles.menuSubtitle}>{t("admin.profile.appSettingsDesc")}</Text>
              </View>
              <ChevronRight size={20} color={colors.textSecondary} />
            </Pressable>
          </View>
        </Animated.View>

        {/* Logout Button */}
        <Animated.View style={[styles.logoutSection, getAnimatedStyle(logoutAnim)]}>
          <Pressable
            style={styles.logoutButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              setShowLogoutConfirm(true);
            }}
          >
            <LogOut size={20} color={colors.error} />
            <Text style={styles.logoutButtonText}>{t("auth.logout")}</Text>
          </Pressable>
          <Text style={styles.versionText}>v{appVersion}</Text>
        </Animated.View>
      </ScrollView>

      {/* Logout Confirmation Bottom Sheet - Matches student/instructor pattern */}
      <BottomSheet
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        showCloseButton={false}
        showHandle={true}
      >
        <View style={styles.logoutContent}>
          {/* Warning Icon */}
          <View style={styles.logoutIcon}>
            <AlertTriangle size={32} color={colors.error} />
          </View>

          {/* Title */}
          <Text style={styles.logoutTitle}>{t("auth.logout")}</Text>

          {/* Message */}
          <Text style={styles.logoutMessage}>{t("auth.logoutConfirmMessage")}</Text>

          {/* Buttons */}
          <View style={styles.logoutButtons}>
            <Button
              title={t("auth.logout")}
              color="danger"
              onPress={handleLogout}
              loading={isLoggingOut}
              fullWidth
            />
            <Button
              title={t("common.cancel")}
              variant="outline"
              onPress={() => setShowLogoutConfirm(false)}
              disabled={isLoggingOut}
              fullWidth
            />
          </View>
        </View>
      </BottomSheet>

      <FeedbackModalComponent />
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
    paddingBottom: 32,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: "700" as const,
    color: colors.text,
  },
  // Profile Card
  profileCard: {
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  avatarContainer: {
    position: "relative" as const,
  },
  cameraButton: {
    position: "absolute" as const,
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 2,
    borderColor: colors.card,
  },
  cameraButtonDisabled: {
    opacity: 0.7,
  },
  profileInfo: {
    marginTop: 16,
    alignItems: "center" as const,
  },
  profileName: {
    fontSize: 20,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  roleBadge: {
    backgroundColor: colors.primary + "20",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: colors.primary,
  },
  // Section
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  menuSection: {
    marginBottom: 20,
  },
  menuCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  menuItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    padding: 16,
  },
  menuItemPressed: {
    opacity: 0.7,
  },
  menuContent: {
    flex: 1,
    marginLeft: 12,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Logout Section
  logoutSection: {
    marginTop: 8,
    marginBottom: 16,
    alignItems: "center" as const,
  },
  logoutButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.error,
    backgroundColor: colors.card,
    width: "100%" as const,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: colors.error,
  },
  versionText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 16,
  },
  // Logout Bottom Sheet
  logoutContent: {
    alignItems: "center" as const,
  },
  logoutIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.error + "15",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 24,
  },
  logoutTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    marginBottom: 8,
    textAlign: "center" as const,
    color: colors.text,
  },
  logoutMessage: {
    fontSize: 16,
    textAlign: "center" as const,
    marginBottom: 32,
    lineHeight: 24,
    color: colors.textSecondary,
  },
  logoutButtons: {
    flexDirection: "column" as const,
    gap: 8,
    width: "100%" as const,
  },
}));
