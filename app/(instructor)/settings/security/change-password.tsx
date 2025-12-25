/**
 * Change Password Screen for Instructors
 * Allows instructors to update their password with validation
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { View, Text, KeyboardAvoidingView, Platform, ScrollView, Animated } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as Haptics from "expo-haptics";
import { CheckCircle, Circle } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { ScreenHeader, Button, Input } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { validatePassword } from "@/utils/validation";
import { changePassword, getErrorMessage } from "@/api";
import { useAuth } from "@/hooks";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";

interface ChangePasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ChangePasswordScreen() {
  const styles = useScreenStyles();
  const { t } = useTranslation();
  const { logout } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Animation refs for staggered entrance
  const currentPasswordFade = useRef(new Animated.Value(0)).current;
  const currentPasswordSlide = useRef(new Animated.Value(20)).current;
  const newPasswordFade = useRef(new Animated.Value(0)).current;
  const newPasswordSlide = useRef(new Animated.Value(20)).current;
  const confirmPasswordFade = useRef(new Animated.Value(0)).current;
  const confirmPasswordSlide = useRef(new Animated.Value(20)).current;
  const requirementsFade = useRef(new Animated.Value(0)).current;
  const requirementsSlide = useRef(new Animated.Value(20)).current;
  const buttonFade = useRef(new Animated.Value(0)).current;
  const buttonSlide = useRef(new Animated.Value(20)).current;

  // Entrance animations
  useEffect(() => {
    const createAnimation = (fadeValue: Animated.Value, slideValue: Animated.Value) => {
      return Animated.parallel([
        Animated.timing(fadeValue, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(slideValue, {
          toValue: 0,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]);
    };

    Animated.stagger(80, [
      createAnimation(currentPasswordFade, currentPasswordSlide),
      createAnimation(newPasswordFade, newPasswordSlide),
      createAnimation(confirmPasswordFade, confirmPasswordSlide),
      createAnimation(requirementsFade, requirementsSlide),
      createAnimation(buttonFade, buttonSlide),
    ]).start();
  }, [
    currentPasswordFade,
    currentPasswordSlide,
    newPasswordFade,
    newPasswordSlide,
    confirmPasswordFade,
    confirmPasswordSlide,
    requirementsFade,
    requirementsSlide,
    buttonFade,
    buttonSlide,
  ]);

  // Validation schema
  const changePasswordSchema = z
    .object({
      currentPassword: z.string().min(1, t("security.password.currentRequired")),
      newPassword: z
        .string()
        .min(8, t("security.password.minLength"))
        .regex(/[A-Z]/, t("security.password.hasUppercase"))
        .regex(/[0-9]/, t("security.password.hasNumber"))
        .regex(/[!@#$%^&*()\-_+=,.?":{}|<>[\]\\;'`~]/, t("security.password.hasSpecialChar")),
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("security.password.mismatch"),
      path: ["confirmPassword"],
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: t("security.password.mustBeDifferent"),
      path: ["newPassword"],
    });

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  // Watch password for real-time validation
  const newPassword = watch("newPassword");
  const validation = validatePassword(newPassword || "");

  const onSubmit = useCallback(
    async (data: ChangePasswordFormData) => {
      setIsLoading(true);
      setApiError(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      try {
        await changePassword({
          currentPassword: data.currentPassword,
          newPassword: data.newPassword,
          confirmPassword: data.confirmPassword,
        });

        // Success haptic
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Clear local auth state
        await logout();

        // Navigate to success screen
        router.replace("/(instructor)/settings/security/password-success");
      } catch (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errorMessage = getErrorMessage(error);
        setApiError(errorMessage);
      } finally {
        setIsLoading(false);
      }
    },
    [logout]
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader title={t("security.changePassword")} includeSafeArea={false} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* API Error Banner */}
          {apiError && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{apiError}</Text>
            </View>
          )}

          {/* Current Password */}
          <Animated.View
            style={{
              opacity: currentPasswordFade,
              transform: [{ translateY: currentPasswordSlide }],
            }}
          >
            <Controller
              control={control}
              name="currentPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t("security.password.current")}
                  placeholder={t("security.password.currentPlaceholder")}
                  secureTextEntry
                  autoComplete="password"
                  value={value}
                  onChangeText={(text) => {
                    setApiError(null);
                    onChange(text);
                  }}
                  onBlur={onBlur}
                  error={errors.currentPassword?.message}
                />
              )}
            />
          </Animated.View>

          {/* New Password */}
          <Animated.View
            style={{
              opacity: newPasswordFade,
              transform: [{ translateY: newPasswordSlide }],
            }}
          >
            <Controller
              control={control}
              name="newPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t("security.password.new")}
                  placeholder={t("security.password.newPlaceholder")}
                  secureTextEntry
                  autoComplete="password-new"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.newPassword?.message}
                />
              )}
            />
          </Animated.View>

          {/* Confirm Password */}
          <Animated.View
            style={{
              opacity: confirmPasswordFade,
              transform: [{ translateY: confirmPasswordSlide }],
            }}
          >
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t("security.password.confirm")}
                  placeholder={t("security.password.confirmPlaceholder")}
                  secureTextEntry
                  autoComplete="password-new"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirmPassword?.message}
                />
              )}
            />
          </Animated.View>

          {/* Password Requirements */}
          <Animated.View
            style={[
              styles.requirementsContainer,
              {
                opacity: requirementsFade,
                transform: [{ translateY: requirementsSlide }],
              },
            ]}
          >
            <Text style={styles.requirementsTitle}>{t("security.password.requirements")}</Text>

            <PasswordRequirement
              label={t("security.password.minLength")}
              isMet={validation.hasMinLength}
            />
            <PasswordRequirement
              label={t("security.password.hasUppercase")}
              isMet={validation.hasUppercase}
            />
            <PasswordRequirement
              label={t("security.password.hasNumber")}
              isMet={validation.hasNumber}
            />
            <PasswordRequirement
              label={t("security.password.hasSpecialChar")}
              isMet={validation.hasSpecialChar}
            />
          </Animated.View>

          {/* Submit Button */}
          <Animated.View
            style={{
              opacity: buttonFade,
              transform: [{ translateY: buttonSlide }],
              marginTop: 16,
            }}
          >
            <Button
              title={t("security.password.updateButton")}
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              fullWidth
              style={styles.submitButton}
            />
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/**
 * Password Requirement Indicator
 */
function PasswordRequirement({ label, isMet }: { label: string; isMet: boolean }) {
  const { colors } = useStyles();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
      {isMet ? (
        <CheckCircle size={18} color={colors.success} />
      ) : (
        <Circle size={18} color={colors.textSecondary} />
      )}
      <Text
        style={{
          fontSize: 14,
          marginLeft: 10,
          color: isMet ? colors.success : colors.textSecondary,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 40,
  },
  errorBanner: {
    backgroundColor: `${colors.error}15`,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: `${colors.error}30`,
  },
  errorBannerText: {
    fontSize: 14,
    color: colors.error,
    textAlign: "center",
  },
  requirementsContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  requirementsTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  submitButton: {
    borderRadius: 9999,
  },
}));
