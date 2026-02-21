/**
 * Admin Home Screen
 * Landing page for admin users with QR scanner access
 */

import { View, Text, Pressable, Animated } from "react-native";
import { router } from "expo-router";
import { QrCode } from "lucide-react-native";
import { useRef } from "react";
import * as Haptics from "expo-haptics";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { ScreenContainer, DashboardScreenHeader } from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { SCALE, ANIMATION_DURATION } from "@/utils/animations";
import { useDeviceType } from "@/utils/responsive";

export default function AdminHomeScreen() {
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user, fullName } = useAuth();
  const { isTablet } = useDeviceType();
  const styles = useAdminHomeStyles(isTablet);

  // Get display name for welcome message
  // Priority: fullName (from firstName + lastName) > email prefix > fallback
  const displayName = (() => {
    if (fullName && fullName.trim()) {
      return fullName;
    }
    // Fall back to email prefix (before @) instead of full email
    if (user?.email) {
      return user.email.split("@")[0] ?? "";
    }
    return "";
  })();

  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handleScanQR = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/(admin)/qr-scanner");
  };

  return (
    <ScreenContainer>
      <DashboardScreenHeader
        title={t("admin.home.title")}
        subtitle={t("admin.home.welcome", { name: displayName })}
        fullName={displayName}
        profileImage={user?.profileImage}
      />

      <View style={styles.content}>
        {/* QR Scanner Card */}
        <Pressable onPress={handleScanQR} onPressIn={handlePressIn} onPressOut={handlePressOut}>
          <Animated.View style={[styles.scannerCard, { transform: [{ scale: scaleAnim }] }]}>
            <View style={[styles.iconContainer, { backgroundColor: colors.primary + "20" }]}>
              <QrCode size={isTablet ? 64 : 48} color={colors.primary} />
            </View>
            <Text style={styles.cardTitle}>{t("admin.home.scanQRCode")}</Text>
            <Text style={styles.cardDescription}>{t("admin.home.scanQRDescription")}</Text>
          </Animated.View>
        </Pressable>

        {/* Instructions */}
        <View style={styles.instructionsCard}>
          <Text style={styles.instructionsTitle}>{t("admin.home.howItWorks")}</Text>
          <View style={styles.instructionStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepText}>{t("admin.home.step1")}</Text>
          </View>
          <View style={styles.instructionStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>2</Text>
            </View>
            <Text style={styles.stepText}>{t("admin.home.step2")}</Text>
          </View>
          <View style={styles.instructionStep}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>3</Text>
            </View>
            <Text style={styles.stepText}>{t("admin.home.step3")}</Text>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const useAdminHomeStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    content: {
      flex: 1,
      padding: isTablet ? 48 : 20,
      maxWidth: isTablet ? 700 : undefined,
      alignSelf: "center" as const,
      width: "100%" as const,
    },
    scannerCard: {
      backgroundColor: colors.card,
      borderRadius: isTablet ? 20 : 16,
      padding: isTablet ? 48 : 32,
      alignItems: "center" as const,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: isTablet ? 32 : 24,
    },
    iconContainer: {
      width: isTablet ? 120 : 80,
      height: isTablet ? 120 : 80,
      borderRadius: isTablet ? 60 : 40,
      alignItems: "center" as const,
      justifyContent: "center" as const,
      marginBottom: isTablet ? 24 : 16,
    },
    cardTitle: {
      fontSize: isTablet ? 28 : 20,
      fontWeight: "700" as const,
      color: colors.text,
      marginBottom: isTablet ? 12 : 8,
      textAlign: "center" as const,
    },
    cardDescription: {
      fontSize: isTablet ? 18 : 14,
      color: colors.textSecondary,
      textAlign: "center" as const,
    },
    instructionsCard: {
      backgroundColor: colors.card,
      borderRadius: isTablet ? 16 : 12,
      padding: isTablet ? 32 : 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    instructionsTitle: {
      fontSize: isTablet ? 22 : 16,
      fontWeight: "600" as const,
      color: colors.text,
      marginBottom: isTablet ? 24 : 16,
    },
    instructionStep: {
      flexDirection: "row" as const,
      alignItems: "flex-start" as const,
      marginBottom: isTablet ? 20 : 12,
    },
    stepNumber: {
      width: isTablet ? 36 : 24,
      height: isTablet ? 36 : 24,
      borderRadius: isTablet ? 18 : 12,
      backgroundColor: colors.primary + "20",
      alignItems: "center" as const,
      justifyContent: "center" as const,
      marginRight: isTablet ? 16 : 12,
    },
    stepNumberText: {
      fontSize: isTablet ? 16 : 12,
      fontWeight: "600" as const,
      color: colors.primary,
    },
    stepText: {
      flex: 1,
      fontSize: isTablet ? 18 : 14,
      color: colors.textSecondary,
      lineHeight: isTablet ? 26 : 20,
    },
  }))();
