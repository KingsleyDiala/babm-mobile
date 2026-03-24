/**
 * Forgot Password Screen
 * User enters email to receive a 6-digit password reset code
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
import { router } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail } from "lucide-react-native";

import { createThemedStyles, useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, Input, GradientBackground, BackButton } from "@/components/ui";
import { textStyles } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { requestPasswordResetCode } from "@/api/auth.api";
import { getErrorMessage } from "@/api/client";
import { useFeedback } from "@/hooks/useFeedback";
import { logger } from "@/utils/logger";

type ForgotPasswordFormData = {
  email: string;
};

export default function ForgotPasswordScreen() {
  const { colors } = useStyles();
  const styles = useScreenStyles();
  const { t } = useTranslation();

  const { showError, FeedbackModalComponent } = useFeedback();
  const [isLoading, setIsLoading] = useState(false);

  // Animation values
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

  const emailSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t("auth.invalidEmail")),
      }),
    [t]
  );

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true);
    try {
      await requestPasswordResetCode(data.email);

      // Always navigate (API returns 200 even for non-existent emails — enumeration prevention)
      router.push({
        pathname: "/(auth)/verify-reset-code",
        params: { email: data.email },
      });
    } catch (error) {
      // Network/server error only — the API never returns error for invalid emails
      const errorMessage = getErrorMessage(error);
      showError({
        title: t("common.error"),
        message: errorMessage,
      });
      logger.error("Password reset code request failed", { context: { error } });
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
                  <Mail size={40} color={brandColors.primary.cyan} />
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
                  {t("auth.forgotPassword")}
                </Text>
                <Text
                  style={[styles.subtitleText, textStyles.body, { color: colors.textSecondary }]}
                >
                  {t("auth.forgotPasswordDescription")}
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
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <Input
                      label={t("auth.email")}
                      placeholder={t("auth.emailPlaceholder")}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.email?.message}
                    />
                  )}
                />

                <View style={styles.buttonContainer}>
                  <Button
                    title={t("auth.sendResetCode")}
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

const useScreenStyles = createThemedStyles(() => ({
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
  buttonContainer: {
    marginTop: 16,
  },
}));
