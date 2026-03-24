/**
 * Reset Password Screen
 * User sets a new password after verifying their reset code.
 * Receives a reset token via route params.
 * On success, navigates to login screen.
 */

import { useState, useRef, useEffect, useMemo } from "react";
import {
  View,
  Text,
  Animated,
  Keyboard,
  TouchableWithoutFeedback,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as Haptics from "expo-haptics";
import { Lock, Check, X as XIcon } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, Input, GradientBackground, BackButton } from "@/components/ui";
import { textStyles } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { confirmPasswordReset } from "@/api/auth.api";
import { getErrorMessage } from "@/api/client";
import { useFeedback } from "@/hooks/useFeedback";
import { logger } from "@/utils/logger";

type ResetPasswordFormData = {
  password: string;
  confirmPassword: string;
};

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { colors } = useStyles();
  const styles = useScreenStyles();
  const { t } = useTranslation();

  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();
  const [isLoading, setIsLoading] = useState(false);

  // Animations
  const iconFadeAnim = useRef(new Animated.Value(0)).current;
  const iconScaleAnim = useRef(new Animated.Value(0.9)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(15)).current;
  const formFadeAnim = useRef(new Animated.Value(0)).current;
  const formSlideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const config = {
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    };

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(iconFadeAnim, { toValue: 1, ...config }),
        Animated.timing(iconScaleAnim, { toValue: 1, ...config }),
      ]).start();
    }, STAGGER_DELAY * 0);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(titleFadeAnim, { toValue: 1, ...config }),
        Animated.timing(titleSlideAnim, { toValue: 0, ...config }),
      ]).start();
    }, STAGGER_DELAY * 1);

    setTimeout(() => {
      Animated.parallel([
        Animated.timing(formFadeAnim, { toValue: 1, ...config }),
        Animated.timing(formSlideAnim, { toValue: 0, ...config }),
      ]).start();
    }, STAGGER_DELAY * 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const passwordSchema = useMemo(
    () =>
      z
        .object({
          password: z
            .string()
            .min(8, t("auth.passwordMinLength"))
            .regex(/[A-Z]/, t("auth.passwordUppercase"))
            .regex(/[a-z]/, t("auth.passwordLowercase"))
            .regex(/[0-9]/, t("auth.passwordNumber"))
            .regex(/[@$!%*?&]/, t("auth.passwordSpecial")),
          confirmPassword: z.string(),
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: t("auth.passwordsDontMatch"),
          path: ["confirmPassword"],
        }),
    [t]
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const watchedPassword = watch("password");

  // Password requirements checklist
  const requirements = useMemo(
    () => [
      { key: "length", label: t("auth.req8Chars"), met: watchedPassword.length >= 8 },
      { key: "upper", label: t("auth.reqUppercase"), met: /[A-Z]/.test(watchedPassword) },
      { key: "lower", label: t("auth.reqLowercase"), met: /[a-z]/.test(watchedPassword) },
      { key: "number", label: t("auth.reqNumber"), met: /[0-9]/.test(watchedPassword) },
      {
        key: "special",
        label: t("auth.reqSpecialChar"),
        met: /[@$!%*?&]/.test(watchedPassword),
      },
    ],
    [watchedPassword, t]
  );

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      showError({
        title: t("common.error"),
        message: t("auth.tokenExpired"),
      });
      return;
    }

    setIsLoading(true);
    try {
      await confirmPasswordReset(token, data.password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      showSuccess({
        title: t("auth.passwordResetSuccess"),
        message: t("auth.passwordResetSuccessDescription"),
      });

      // Navigate to login after a short delay
      setTimeout(() => {
        router.replace("/(auth)/login");
      }, 1500);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const errorMessage = getErrorMessage(error);
      showError({
        title: t("common.error"),
        message: errorMessage || t("auth.tokenExpired"),
      });
      logger.error("Password reset failed", { context: { error } });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <GradientBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.backButtonContainer}>
              <BackButton onPress={() => router.back()} />
            </View>

            <View style={styles.centeredContent}>
              {/* Icon */}
              <Animated.View
                style={[
                  styles.iconContainer,
                  { opacity: iconFadeAnim, transform: [{ scale: iconScaleAnim }] },
                ]}
              >
                <View
                  style={[styles.iconBox, { backgroundColor: brandColors.primary.cyan + "20" }]}
                >
                  <Lock size={40} color={brandColors.primary.cyan} />
                </View>
              </Animated.View>

              {/* Title */}
              <Animated.View
                style={[
                  styles.titleContainer,
                  {
                    opacity: titleFadeAnim,
                    transform: [{ translateY: titleSlideAnim }],
                  },
                ]}
              >
                <Text style={[styles.titleText, textStyles.h2, { color: colors.text }]}>
                  {t("auth.newPassword")}
                </Text>
                <Text
                  style={[styles.subtitleText, textStyles.body, { color: colors.textSecondary }]}
                >
                  {t("auth.newPasswordDescription")}
                </Text>
              </Animated.View>

              {/* Form */}
              <Animated.View
                style={[
                  styles.formContainer,
                  {
                    opacity: formFadeAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label={t("auth.newPasswordLabel")}
                      placeholder={t("auth.newPasswordPlaceholder")}
                      secureTextEntry
                      autoComplete="new-password"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.password?.message}
                    />
                  )}
                />

                {/* Requirements checklist */}
                {watchedPassword.length > 0 && (
                  <View style={styles.requirementsList}>
                    {requirements.map((req) => (
                      <View key={req.key} style={styles.requirementRow}>
                        {req.met ? (
                          <Check size={14} color={colors.success} strokeWidth={3} />
                        ) : (
                          <XIcon size={14} color={colors.textTertiary} strokeWidth={2} />
                        )}
                        <Text
                          style={[
                            styles.requirementText,
                            { color: req.met ? colors.success : colors.textTertiary },
                          ]}
                        >
                          {req.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={{ marginTop: 8 }}>
                  <Controller
                    control={control}
                    name="confirmPassword"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label={t("auth.confirmPasswordLabel")}
                        placeholder={t("auth.confirmPasswordPlaceholder")}
                        secureTextEntry
                        autoComplete="new-password"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.confirmPassword?.message}
                      />
                    )}
                  />
                </View>

                <View style={styles.buttonContainer}>
                  <Button
                    title={t("auth.resetPasswordButton")}
                    onPress={handleSubmit(onSubmit)}
                    loading={isLoading}
                    fullWidth
                  />
                </View>
              </Animated.View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      <FeedbackModalComponent />
    </View>
  );
}

const useScreenStyles = createThemedStyles((_colors) => ({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  backButtonContainer: {
    marginTop: 60,
    marginBottom: 12,
  },
  centeredContent: {
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
    flex: 1,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 20,
    marginTop: 20,
  },
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  titleText: {
    textAlign: "center",
    marginBottom: 8,
  },
  subtitleText: {
    textAlign: "center",
    lineHeight: 22,
  },
  formContainer: {
    marginTop: 20,
  },
  requirementsList: {
    marginTop: 12,
    marginBottom: 4,
    gap: 6,
  },
  requirementRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  requirementText: {
    fontSize: 13,
  },
  buttonContainer: {
    marginTop: 24,
  },
}));
