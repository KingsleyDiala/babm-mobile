/**
 * Two-Factor Verification Screen
 * Shown during login when 2FA is enabled
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
  TextInput,
  Animated,
  Alert,
  Keyboard,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Shield, Mail, Key, ArrowLeft } from "lucide-react-native";

import { useStyles, createThemedStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, GradientBackground } from "@/components/ui";
import { textStyles } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { tokenManager, getErrorMessage } from "@/api";
import { setAuthUserAtom } from "@/store";
import { useSetAtom } from "jotai";
import {
  verifyTotpCode,
  verifyBackupCode,
  sendEmailOtp,
  verifyEmailOtp,
} from "@/api/two-factor.api";
import { apiClient } from "@/api";
import { logger } from "@/utils/logger";

type VerificationMethod = "totp" | "email" | "backup";

// OTP Input Boxes Component
interface OtpInputBoxesProps {
  value: string;
  onChange: (value: string) => void;
  hasError?: boolean;
  length?: number;
}

function OtpInputBoxes({ value, onChange, hasError = false, length = 6 }: OtpInputBoxesProps) {
  const { colors } = useStyles();
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const scaleAnims = useRef<Animated.Value[]>(
    Array.from({ length }, () => new Animated.Value(1))
  ).current;

  // Split value into array of digits
  const digits = value.split("").concat(Array(length - value.length).fill(""));

  const handleDigitChange = useCallback(
    (index: number, digit: string) => {
      // Only allow single digit
      const cleanDigit = digit.replace(/\D/g, "").slice(-1);

      // Build new value
      const newDigits = [...digits];
      newDigits[index] = cleanDigit;
      const newValue = newDigits.join("").replace(/\s/g, "");
      onChange(newValue);

      // Auto-focus next input
      if (cleanDigit && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }

      // Haptic feedback
      if (cleanDigit) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    },
    [digits, onChange, length]
  );

  const handleKeyPress = useCallback(
    (index: number, key: string) => {
      if (key === "Backspace" && !digits[index] && index > 0) {
        // Focus previous input on backspace if current is empty
        inputRefs.current[index - 1]?.focus();
      }
    },
    [digits]
  );

  const handleFocus = useCallback(
    (index: number) => {
      const anim = scaleAnims[index];
      if (anim) {
        Animated.spring(anim, {
          toValue: 1.05,
          useNativeDriver: true,
          friction: 8,
        }).start();
      }
    },
    [scaleAnims]
  );

  const handleBlur = useCallback(
    (index: number) => {
      const anim = scaleAnims[index];
      if (anim) {
        Animated.spring(anim, {
          toValue: 1,
          useNativeDriver: true,
          friction: 8,
        }).start();
      }
    },
    [scaleAnims]
  );

  return (
    <View style={otpStyles.container}>
      {digits.map((digit, index) => {
        const scaleAnim = scaleAnims[index];
        return (
          <Animated.View
            key={index}
            style={[
              otpStyles.boxWrapper,
              scaleAnim ? { transform: [{ scale: scaleAnim }] } : undefined,
            ]}
          >
            <TextInput
              ref={(ref) => {
                inputRefs.current[index] = ref;
              }}
              style={[
                otpStyles.box,
                {
                  backgroundColor: colors.card,
                  borderColor: hasError ? colors.error : digit ? colors.primary : colors.border,
                  color: colors.text,
                },
              ]}
              value={digit}
              onChangeText={(text) => handleDigitChange(index, text)}
              onKeyPress={({ nativeEvent }) => handleKeyPress(index, nativeEvent.key)}
              onFocus={() => handleFocus(index)}
              onBlur={() => handleBlur(index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              textAlign="center"
              autoFocus={index === 0}
            />
          </Animated.View>
        );
      })}
    </View>
  );
}

const otpStyles = {
  container: {
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    gap: 10,
  },
  boxWrapper: {
    flex: 1,
    maxWidth: 52,
  },
  box: {
    height: 56,
    borderRadius: 12,
    borderWidth: 2,
    fontSize: 24,
    fontWeight: "700" as const,
  },
};

export default function TwoFactorVerifyScreen() {
  const { colors } = useStyles();
  const styles = useScreenStyles();
  const { t } = useTranslation();
  const setAuthUser = useSetAtom(setAuthUserAtom);
  const insets = useSafeAreaInsets();

  // Get params from login
  const params = useLocalSearchParams<{
    partialToken: string;
    email: string;
    entityType: string;
    entityId: string;
    accountId: string;
    userType: string;
  }>();

  // State
  const [method, setMethod] = useState<VerificationMethod>("totp");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Entrance animation
  useEffect(() => {
    const animationConfig = {
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    };

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, ...animationConfig }),
        Animated.timing(slideAnim, { toValue: 0, ...animationConfig }),
      ]).start();
    }, STAGGER_DELAY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [resendCooldown]);

  // Handle code input
  const handleCodeChange = useCallback(
    (text: string) => {
      // For TOTP, only allow digits
      // For backup codes, allow alphanumeric
      const cleanText =
        method === "backup"
          ? text.replace(/[^A-Za-z0-9]/g, "").toUpperCase()
          : text.replace(/\D/g, "");

      const maxLength = method === "totp" || method === "email" ? 6 : 8;
      setCode(cleanText.slice(0, maxLength));
      setError(null);
    },
    [method]
  );

  // Send email OTP
  const handleSendEmailOtp = useCallback(async () => {
    if (!params.partialToken) return;

    setIsSendingEmail(true);
    setError(null);

    try {
      await sendEmailOtp(params.partialToken);
      setEmailSent(true);
      setResendCooldown(60); // 60 second cooldown
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsSendingEmail(false);
    }
  }, [params.partialToken]);

  // Complete login after verification
  const completeLogin = useCallback(
    async (tokens: { accessToken: string; refreshToken: string }): Promise<boolean> => {
      try {
        // Store tokens
        await tokenManager.setTokens(tokens.accessToken, tokens.refreshToken);

        // Fetch entity profile
        const entityEndpoint =
          params.userType === "student"
            ? `/fahrschule/students/${params.entityId}`
            : `/fahrschule/instructors/${params.entityId}`;

        let firstName = "";
        let lastName = "";
        let profileImage: string | undefined;

        try {
          const entityResponse = await apiClient.get(entityEndpoint);
          const entityData = entityResponse.data;
          firstName = entityData.first_name || "";
          lastName = entityData.last_name || "";
          profileImage = entityData.image?.url || entityData.profile_image || entityData.image_url;
        } catch {
          firstName = params.email?.split("@")[0] || "";
        }

        // Store user data
        const userData = {
          id: params.accountId || "",
          entityId: params.entityId || "",
          email: params.email || "",
          firstName,
          lastName,
          role: params.entityType as import("@/types").AccountRole,
          userType: params.userType as "student" | "instructor",
          profileImage,
        };

        await tokenManager.setUserData(userData);
        setAuthUser(userData);

        // Navigate to appropriate section
        if (params.userType === "student") {
          router.replace("/(student)/(tabs)");
        } else {
          router.replace("/(instructor)/(tabs)");
        }
        return true;
      } catch (err) {
        logger.error("Failed to complete login after 2FA", { context: { error: err } });
        Alert.alert(t("common.error"), t("auth.loginFailed"));
        return false;
      }
    },
    [params, setAuthUser, t]
  );

  // Verify code
  const handleVerify = useCallback(async () => {
    const requiredLength = method === "totp" || method === "email" ? 6 : 8;
    if (code.length !== requiredLength) {
      setError(t("security.twoFactor.enterValidCode"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (!params.partialToken) {
      setError(t("common.error"));
      return;
    }

    setIsVerifying(true);
    setError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      let result;

      switch (method) {
        case "totp":
          result = await verifyTotpCode(code, params.partialToken);
          break;
        case "email":
          result = await verifyEmailOtp(code, params.partialToken);
          break;
        case "backup":
          result = await verifyBackupCode(code, params.partialToken);
          break;
      }

      // API returns tokens at root level: result.data.accessToken, result.data.refreshToken
      if (result?.data?.accessToken && result?.data?.refreshToken) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await completeLogin({
          accessToken: result.data.accessToken,
          refreshToken: result.data.refreshToken,
        });
      } else {
        throw new Error(t("security.twoFactor.verificationFailed"));
      }
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsVerifying(false);
    }
  }, [code, method, params.partialToken, completeLogin, t]);

  // Switch method
  const handleSwitchMethod = useCallback(
    (newMethod: VerificationMethod) => {
      Haptics.selectionAsync();
      setMethod(newMethod);
      setCode("");
      setError(null);

      // Auto-send email when switching to email method
      if (newMethod === "email" && !emailSent) {
        handleSendEmailOtp();
      }
    },
    [emailSent, handleSendEmailOtp]
  );

  // Go back
  const handleBack = useCallback(() => {
    router.back();
  }, []);

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  // Get title based on method
  const getTitle = () => {
    switch (method) {
      case "totp":
        return t("security.twoFactor.enterAuthenticatorCode");
      case "email":
        return t("security.twoFactor.enterEmailCode");
      case "backup":
        return t("security.twoFactor.enterBackupCode");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <GradientBackground />

      <SafeAreaView style={styles.safeArea} edges={[]}>
        <TouchableWithoutFeedback onPress={dismissKeyboard}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.keyboardView}
          >
            <ScrollView
              contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 8 }]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Back Button */}
              <Pressable style={styles.backButton} onPress={handleBack}>
                <ArrowLeft size={24} color={colors.text} />
              </Pressable>

              <Animated.View
                style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                }}
              >
                {/* Icon */}
                <View style={styles.iconContainer}>
                  <View
                    style={[styles.iconBox, { backgroundColor: brandColors.primary.cyan + "20" }]}
                  >
                    <Shield size={48} color={brandColors.primary.cyan} />
                  </View>
                </View>

                {/* Title */}
                <View style={styles.titleContainer}>
                  <Text style={[styles.titleText, textStyles.h2, { color: colors.text }]}>
                    {t("security.twoFactor.verificationRequired")}
                  </Text>
                  <Text
                    style={[styles.subtitleText, textStyles.body, { color: colors.textSecondary }]}
                  >
                    {getTitle()}
                  </Text>
                </View>

                {/* Method Tabs */}
                <View style={styles.methodTabs}>
                  <Pressable
                    style={[styles.methodTab, method === "totp" && styles.methodTabActive]}
                    onPress={() => handleSwitchMethod("totp")}
                  >
                    <Shield
                      size={18}
                      color={method === "totp" ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.methodTabText,
                        method === "totp" && styles.methodTabTextActive,
                      ]}
                    >
                      {t("security.twoFactor.authenticatorApp")}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.methodTab, method === "email" && styles.methodTabActive]}
                    onPress={() => handleSwitchMethod("email")}
                  >
                    <Mail
                      size={18}
                      color={method === "email" ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.methodTabText,
                        method === "email" && styles.methodTabTextActive,
                      ]}
                    >
                      {t("security.twoFactor.emailCode")}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[styles.methodTab, method === "backup" && styles.methodTabActive]}
                    onPress={() => handleSwitchMethod("backup")}
                  >
                    <Key
                      size={18}
                      color={method === "backup" ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.methodTabText,
                        method === "backup" && styles.methodTabTextActive,
                      ]}
                    >
                      {t("security.twoFactor.backupCode")}
                    </Text>
                  </Pressable>
                </View>

                {/* Email Send Status */}
                {method === "email" && (
                  <View style={styles.emailStatus}>
                    {isSendingEmail ? (
                      <View style={styles.emailStatusRow}>
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text style={styles.emailStatusText}>
                          {t("security.twoFactor.sendingCode")}
                        </Text>
                      </View>
                    ) : emailSent ? (
                      <View style={styles.emailStatusColumn}>
                        <Text style={[styles.emailStatusText, { marginBottom: 16 }]}>
                          {t("security.twoFactor.codeSentTo", { email: params.email })}
                        </Text>
                        {resendCooldown > 0 ? (
                          <View style={styles.timerContainer}>
                            <Text style={styles.timerText}>
                              {`${Math.floor(resendCooldown / 60)}:${(resendCooldown % 60).toString().padStart(2, "0")}`}
                            </Text>
                          </View>
                        ) : (
                          <Pressable onPress={handleSendEmailOtp} style={styles.resendLink}>
                            <Text style={styles.resendLinkText}>
                              {t("security.twoFactor.resendCode")}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    ) : null}
                  </View>
                )}

                {/* Code Input */}
                <View style={styles.inputContainer}>
                  {method === "backup" ? (
                    // Backup code uses single text input
                    <TextInput
                      style={[styles.codeInput, error && styles.codeInputError]}
                      value={code}
                      onChangeText={handleCodeChange}
                      placeholder="XXXXXXXX"
                      placeholderTextColor={colors.textTertiary}
                      keyboardType="default"
                      autoCapitalize="characters"
                      maxLength={8}
                      autoFocus
                      textAlign="center"
                    />
                  ) : (
                    // OTP uses individual digit boxes
                    <OtpInputBoxes value={code} onChange={handleCodeChange} hasError={!!error} />
                  )}
                  {error && <Text style={styles.errorText}>{error}</Text>}
                </View>

                {/* Verify Button */}
                <Button
                  title={t("security.twoFactor.verify")}
                  onPress={handleVerify}
                  loading={isVerifying}
                  disabled={
                    code.length !== (method === "backup" ? 8 : 6) ||
                    (method === "email" && !emailSent)
                  }
                  fullWidth
                />

                {/* Help Text */}
                <View style={styles.helpContainer}>
                  <Text
                    style={[
                      textStyles.caption,
                      { color: colors.textTertiary, textAlign: "center" },
                    ]}
                  >
                    {method === "totp" && t("security.twoFactor.authenticatorHelp")}
                    {method === "email" && t("security.twoFactor.emailHelp")}
                    {method === "backup" && t("security.twoFactor.backupHelp")}
                  </Text>
                </View>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
      </SafeAreaView>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  backButton: {
    marginTop: 8,
    marginBottom: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  iconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  titleText: {
    textAlign: "center",
    marginBottom: 8,
  },
  subtitleText: {
    textAlign: "center",
  },
  methodTabs: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
  },
  methodTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
  },
  methodTabActive: {
    backgroundColor: `${colors.primary}15`,
  },
  methodTabText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  methodTabTextActive: {
    color: colors.primary,
  },
  emailStatus: {
    marginBottom: 24,
    alignItems: "center",
  },
  emailStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  emailStatusColumn: {
    alignItems: "center",
    justifyContent: "center",
  },
  emailStatusText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  timerContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  timerText: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
    fontVariant: ["tabular-nums"],
  },
  resendLink: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  resendLinkText: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.primary,
    textDecorationLine: "underline",
  },
  inputContainer: {
    marginBottom: 24,
  },
  codeInput: {
    width: "100%",
    height: 64,
    backgroundColor: colors.card,
    borderRadius: 16,
    fontSize: 28,
    fontWeight: "600",
    color: colors.text,
    letterSpacing: 8,
    borderWidth: 2,
    borderColor: colors.border,
  },
  codeInputError: {
    borderColor: colors.error,
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
    marginTop: 8,
    textAlign: "center",
  },
  helpContainer: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
}));
