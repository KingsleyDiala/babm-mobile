/**
 * Change Password Screen
 * Allows students to update their password
 */

import { useState, useRef, useEffect } from "react";
import { View, Text, KeyboardAvoidingView, Platform, Animated } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle, Circle } from "lucide-react-native";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, Input, ScreenContainer, ScreenHeader } from "@/components/ui";
import { validatePassword } from "@/utils/validation";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";
import { changePassword, getErrorMessage, isRateLimitError } from "@/api";
import { tokenManager } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";

interface ChangePasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export default function ChangePasswordScreen() {
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();

  // Animation refs for each element
  const currentPasswordFade = useRef(new Animated.Value(0)).current;
  const currentPasswordSlide = useRef(new Animated.Value(20)).current;

  const newPasswordFade = useRef(new Animated.Value(0)).current;
  const newPasswordSlide = useRef(new Animated.Value(20)).current;

  const confirmPasswordFade = useRef(new Animated.Value(0)).current;
  const confirmPasswordSlide = useRef(new Animated.Value(20)).current;

  const requirementsHeaderFade = useRef(new Animated.Value(0)).current;
  const requirementsHeaderSlide = useRef(new Animated.Value(20)).current;

  const requirement1Fade = useRef(new Animated.Value(0)).current;
  const requirement1Slide = useRef(new Animated.Value(20)).current;

  const requirement2Fade = useRef(new Animated.Value(0)).current;
  const requirement2Slide = useRef(new Animated.Value(20)).current;

  const requirement3Fade = useRef(new Animated.Value(0)).current;
  const requirement3Slide = useRef(new Animated.Value(20)).current;

  const requirement4Fade = useRef(new Animated.Value(0)).current;
  const requirement4Slide = useRef(new Animated.Value(20)).current;

  const buttonFade = useRef(new Animated.Value(0)).current;
  const buttonSlide = useRef(new Animated.Value(20)).current;

  // Trigger animations on mount
  useEffect(() => {
    const createEntranceAnimation = (
      fadeValue: Animated.Value,
      slideValue: Animated.Value,
      delay: number
    ) => {
      return Animated.parallel([
        Animated.timing(fadeValue, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          delay,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(slideValue, {
          toValue: 0,
          duration: ANIMATION_DURATION.entrance,
          delay,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]);
    };

    // Stagger animations with 100ms delay between elements
    Animated.stagger(100, [
      createEntranceAnimation(currentPasswordFade, currentPasswordSlide, 0),
      createEntranceAnimation(newPasswordFade, newPasswordSlide, 0),
      createEntranceAnimation(confirmPasswordFade, confirmPasswordSlide, 0),
      createEntranceAnimation(requirementsHeaderFade, requirementsHeaderSlide, 0),
      createEntranceAnimation(requirement1Fade, requirement1Slide, 0),
      createEntranceAnimation(requirement2Fade, requirement2Slide, 0),
      createEntranceAnimation(requirement3Fade, requirement3Slide, 0),
      createEntranceAnimation(requirement4Fade, requirement4Slide, 0),
      createEntranceAnimation(buttonFade, buttonSlide, 0),
    ]).start();
  }, [
    currentPasswordFade,
    currentPasswordSlide,
    newPasswordFade,
    newPasswordSlide,
    confirmPasswordFade,
    confirmPasswordSlide,
    requirementsHeaderFade,
    requirementsHeaderSlide,
    requirement1Fade,
    requirement1Slide,
    requirement2Fade,
    requirement2Slide,
    requirement3Fade,
    requirement3Slide,
    requirement4Fade,
    requirement4Slide,
    buttonFade,
    buttonSlide,
  ]);

  // Create localized validation schema
  const changePasswordSchema = z
    .object({
      currentPassword: z.string().min(1, t("auth.passwordRequired")),
      newPassword: z.string().min(8, t("student.profile.minLength")),
      confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: t("student.profile.passwordMismatch"),
      path: ["confirmPassword"],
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

  // Watch the newPassword field for real-time validation
  const newPassword = watch("newPassword");
  const validation = validatePassword(newPassword || "");

  const onSubmit = async (data: ChangePasswordFormData) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsLoading(true);
    try {
      // Call API to change password
      await changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Password change invalidates sessions - user needs to re-login
      showSuccess({
        title: t("common.success"),
        message: t("student.profile.passwordUpdated"),
        buttonText: t("common.ok"),
        closeOnBackdrop: false,
        onDismiss: async () => {
          // Clear local tokens and redirect to root (handles login redirect)
          // Using "/" avoids cross-navigator issues from nested layouts
          await tokenManager.clearAll();
          router.replace("/");
        },
      });
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      // Get appropriate error message (handles rate limiting automatically)
      const errorMessage = getErrorMessage(error);

      // Show appropriate alert title based on error type
      const alertTitle = isRateLimitError(error) ? t("common.tooManyRequests") : t("common.error");

      showError({
        title: alertTitle,
        message: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const { colors } = useStyles();

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("student.profile.changePassword")} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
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
                label={t("student.profile.currentPassword")}
                placeholder={t("student.profile.currentPasswordPlaceholder")}
                secureTextEntry
                autoComplete="password"
                value={value}
                onChangeText={onChange}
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
                label={t("student.profile.newPassword")}
                placeholder={t("student.profile.newPasswordPlaceholder")}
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

        {/* Confirm New Password */}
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
                label={t("student.profile.confirmNewPassword")}
                placeholder={t("student.profile.confirmNewPasswordPlaceholder")}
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
        <View style={{ marginBottom: 24, padding: 16, borderRadius: 12 }}>
          <Animated.View
            style={{
              opacity: requirementsHeaderFade,
              transform: [{ translateY: requirementsHeaderSlide }],
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 12 }}>
              {t("student.profile.passwordRequirements")}:
            </Text>
          </Animated.View>

          <Animated.View
            style={{
              opacity: requirement1Fade,
              transform: [{ translateY: requirement1Slide }],
            }}
          >
            <PasswordRequirement
              label={t("student.profile.minLength")}
              isMet={validation.hasMinLength}
            />
          </Animated.View>

          <Animated.View
            style={{
              opacity: requirement2Fade,
              transform: [{ translateY: requirement2Slide }],
            }}
          >
            <PasswordRequirement
              label={t("student.profile.hasUppercase")}
              isMet={validation.hasUppercase}
            />
          </Animated.View>

          <Animated.View
            style={{
              opacity: requirement3Fade,
              transform: [{ translateY: requirement3Slide }],
            }}
          >
            <PasswordRequirement
              label={t("student.profile.hasNumber")}
              isMet={validation.hasNumber}
            />
          </Animated.View>

          <Animated.View
            style={{
              opacity: requirement4Fade,
              transform: [{ translateY: requirement4Slide }],
            }}
          >
            <PasswordRequirement
              label={t("student.profile.hasSpecialChar")}
              isMet={validation.hasSpecialChar}
            />
          </Animated.View>
        </View>

        {/* Update Button */}
        <Animated.View
          style={{
            opacity: buttonFade,
            transform: [{ translateY: buttonSlide }],
            marginBottom: 32,
          }}
        >
          <Button
            title={t("student.profile.updatePassword")}
            onPress={handleSubmit(onSubmit)}
            loading={isLoading}
            fullWidth
          />
        </Animated.View>
      </KeyboardAvoidingView>
      <FeedbackModalComponent />
    </ScreenContainer>
  );
}

interface PasswordRequirementProps {
  label: string;
  isMet: boolean;
}

function PasswordRequirement({ label, isMet }: PasswordRequirementProps) {
  const { colors } = useStyles();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
      {isMet ? (
        <CheckCircle size={16} color={colors.success} />
      ) : (
        <Circle size={16} color={colors.textSecondary} />
      )}
      <Text
        style={{
          fontSize: 14,
          marginLeft: 8,
          color: isMet ? colors.success : colors.textSecondary,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
