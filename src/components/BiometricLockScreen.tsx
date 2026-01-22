/**
 * Biometric Lock Screen
 * Overlay shown when app requires biometric authentication
 */

import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from "react-native";
import { Fingerprint, ScanFace, Lock } from "lucide-react-native";
import { useBiometricAuth } from "@/hooks/useBiometricAuth";
import { BiometricType } from "@/services/biometric-auth";
import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { textStyles } from "@/theme";
import { colors as brandColors } from "@/theme/colors";

interface BiometricLockScreenProps {
  onUnlock: () => void;
}

export function BiometricLockScreen({ onUnlock }: BiometricLockScreenProps) {
  const { colors, isDark } = useStyles();
  const { t } = useTranslation();
  const { biometricType, biometricTypeName, isAuthenticating, authenticate } = useBiometricAuth();

  const handleAuthenticate = async () => {
    const result = await authenticate(t("security.biometric.unlockPrompt"));
    if (result.success) {
      onUnlock();
    }
  };

  const renderIcon = () => {
    const iconSize = 64;
    const iconColor = brandColors.primary.cyan;

    switch (biometricType) {
      case BiometricType.FACE_ID:
        return <ScanFace size={iconSize} color={iconColor} />;
      case BiometricType.FINGERPRINT:
        return <Fingerprint size={iconSize} color={iconColor} />;
      default:
        return <Lock size={iconSize} color={iconColor} />;
    }
  };

  // Use a semi-transparent overlay (expo-blur not installed)
  const overlayColor = isDark ? "rgba(0, 0, 0, 0.95)" : "rgba(255, 255, 255, 0.95)";

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: overlayColor }]}>
      <View style={styles.container}>
        <View style={[styles.content, { backgroundColor: colors.surface + "F0" }]}>
          {/* Icon */}
          <View
            style={[styles.iconContainer, { backgroundColor: brandColors.primary.cyan + "15" }]}
          >
            {renderIcon()}
          </View>

          {/* Title */}
          <Text style={[textStyles.h3, styles.title, { color: colors.text }]}>
            {t("security.biometric.appLocked")}
          </Text>

          {/* Description */}
          <Text style={[textStyles.body, styles.description, { color: colors.textSecondary }]}>
            {t("security.biometric.unlockDescription", { type: biometricTypeName })}
          </Text>

          {/* Authenticate Button */}
          <TouchableOpacity
            style={[styles.button, { backgroundColor: brandColors.primary.cyan }]}
            onPress={handleAuthenticate}
            disabled={isAuthenticating}
            activeOpacity={0.8}
          >
            {isAuthenticating ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <>
                {biometricType === BiometricType.FACE_ID ? (
                  <ScanFace size={20} color="white" style={styles.buttonIcon} />
                ) : (
                  <Fingerprint size={20} color="white" style={styles.buttonIcon} />
                )}
                <Text style={[textStyles.button, styles.buttonText]}>
                  {t("security.biometric.unlockButton", { type: biometricTypeName })}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 100,
  },
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  content: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    textAlign: "center",
    marginBottom: 8,
  },
  description: {
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 22,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 999,
    width: "100%",
    minHeight: 52,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: "white",
    fontWeight: "600",
  },
});

export default BiometricLockScreen;
