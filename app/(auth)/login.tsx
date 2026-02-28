/**
 * Login Screen
 * Email/password authentication with biometric support
 */

import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Keyboard,
  TouchableWithoutFeedback,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { useSetAtom, useAtom } from "jotai";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GraduationCap, ClipboardCheck, Settings } from "lucide-react-native";

import { useStyles, createThemedStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, Input, GradientBackground, BackButton } from "@/components/ui";
import { userTypePreferenceAtom, setAuthUserAtom } from "@/store";
import { textStyles } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { apiClient, getErrorMessage, isApiError, tokenManager } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";
import { logger } from "@/utils/logger";

// Validation schema type
type LoginFormData = {
  email: string;
  password: string;
};

export default function LoginScreen() {
  const { colors } = useStyles();
  const styles = useLoginStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [userType, setUserTypePreference] = useAtom(userTypePreferenceAtom);
  const setAuthUser = useSetAtom(setAuthUserAtom);

  const { showError, FeedbackModalComponent } = useFeedback();

  const [isLoading, setIsLoading] = useState(false);

  // Animation values
  const logoFadeAnim = useRef(new Animated.Value(0)).current;
  const logoScaleAnim = useRef(new Animated.Value(0.9)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(15)).current;
  const formFadeAnim = useRef(new Animated.Value(0)).current;
  const formSlideAnim = useRef(new Animated.Value(20)).current;

  // Create localized validation schema
  const loginSchema = z.object({
    email: z.string().email(t("auth.invalidEmail")),
    password: z.string().min(1, t("auth.passwordRequired")),
  });

  // Run entrance animations with consistent app-wide timing
  // Uses STAGGER_DELAY (150ms) between each item
  // Animation refs are stable (from useRef) and don't need to be in deps
  useEffect(() => {
    const animationConfig = {
      duration: ANIMATION_DURATION.entrance, // 400ms for visible transitions
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    };

    // Logo animation - item 1
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(logoFadeAnim, { toValue: 1, ...animationConfig }),
        Animated.timing(logoScaleAnim, { toValue: 1, ...animationConfig }),
      ]).start();
    }, STAGGER_DELAY * 0);

    // Title animation - item 2
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(titleFadeAnim, { toValue: 1, ...animationConfig }),
        Animated.timing(titleSlideAnim, { toValue: 0, ...animationConfig }),
      ]).start();
    }, STAGGER_DELAY * 1);

    // Form animation - item 3
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(formFadeAnim, { toValue: 1, ...animationConfig }),
        Animated.timing(formSlideAnim, { toValue: 0, ...animationConfig }),
      ]).start();
    }, STAGGER_DELAY * 2);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    try {
      // Call login API with login_as parameter for role validation
      // Backend validates role BEFORE creating session to prevent orphaned sessions
      const response = await apiClient.post("/accounts/login", {
        email: data.email,
        password: data.password,
        // Send expected role so backend can validate before creating session
        login_as:
          userType === "student" ? "STUDENT" : userType === "instructor" ? "INSTRUCTOR" : undefined,
      });

      const responseData = response.data.data;
      const { account } = responseData;

      // Check if 2FA is required
      if (responseData.two_factor_required && responseData.partialToken) {
        // Navigate to 2FA verification screen
        const detectedUserType =
          account.entity_type === "STUDENT"
            ? "student"
            : account.entity_type === "INSTRUCTOR"
              ? "instructor"
              : "admin";
        router.push({
          pathname: "/(auth)/two-factor-verify",
          params: {
            partialToken: responseData.partialToken,
            email: account.email,
            entityType: account.entity_type,
            entityId: account.entity_id,
            accountId: account.id,
            userType: detectedUserType,
            onboardingCompletedAt: account.onboarding_completed_at || "",
          },
        });
        return;
      }

      // Check if 2FA setup is required (enforcement)
      if (responseData.two_factor_setup_required && responseData.partialToken) {
        const detectedUserType =
          account.entity_type === "STUDENT"
            ? "student"
            : account.entity_type === "INSTRUCTOR"
              ? "instructor"
              : "admin";
        router.push({
          pathname: "/(auth)/two-factor-setup" as never,
          params: {
            partialToken: responseData.partialToken,
            email: account.email,
            entityType: account.entity_type,
            entityId: account.entity_id,
            accountId: account.id,
            userType: detectedUserType,
            onboardingCompletedAt: account.onboarding_completed_at || "",
          },
        });
        return;
      }

      // Determine user type from account entity_type
      const detectedUserType =
        account.entity_type === "STUDENT"
          ? "student"
          : account.entity_type === "INSTRUCTOR"
            ? "instructor"
            : "admin";

      // For mobile apps, tokens should be returned in response body
      // Backend detects mobile client via X-Client-Type header and returns tokens
      const tokens = responseData.tokens;
      if (!tokens?.accessToken || !tokens?.refreshToken) {
        // This shouldn't happen if X-Client-Type header is set correctly
        logger.error("Login succeeded but no tokens returned in response", {
          hasTokensField: !!responseData.tokens,
          responseKeys: Object.keys(responseData),
        });
        showError({
          title: t("common.error"),
          message: "Login failed: No authentication tokens received. Please try again.",
        });
        return;
      }

      await tokenManager.setTokens(tokens.accessToken, tokens.refreshToken);
      logger.debug("Tokens stored successfully");

      // Fetch entity profile to get proper name and profile image
      // Note: detectedUserType is already defined above during validation
      let firstName = "";
      let lastName = "";
      let profileImage: string | undefined;

      // Fetch profile data based on user type
      // For admin (entity_type = USER), entity_id points to User table
      // For student/instructor, entity_id points to Student/Instructor table
      if (detectedUserType === "admin") {
        // Admin users have entity_type = USER, entity_id = user_id
        // Fetch user profile from users endpoint
        try {
          const userResponse = await apiClient.get(`/users/${account.entity_id}`);
          const userData = userResponse.data?.data || userResponse.data;

          firstName = userData.first_name || "";
          lastName = userData.last_name || "";
          // Profile image might be in image object or direct URL
          profileImage = userData.image?.url || userData.profile_image || undefined;
        } catch (userError) {
          // Fallback to email prefix if user fetch fails
          logger.warn("Failed to fetch admin user profile", { context: { userError } });
          firstName = account.email.split("@")[0];
          lastName = "";
          profileImage = undefined;
        }
      } else {
        // Fetch entity profile for student/instructor
        try {
          const entityEndpoint =
            detectedUserType === "student"
              ? `/fahrschule/students/${account.entity_id}`
              : `/fahrschule/instructors/${account.entity_id}`;

          const entityResponse = await apiClient.get(entityEndpoint);
          // Backend returns data directly at response.data (not nested in data.data)
          const entityData = entityResponse.data;

          firstName = entityData.first_name || "";
          lastName = entityData.last_name || "";
          // Profile image might be in image object or direct URL
          profileImage = entityData.image?.url || entityData.profile_image || entityData.image_url;
        } catch (entityError) {
          // Fallback to email name if entity fetch fails
          logger.warn("Failed to fetch entity profile", { context: { entityError } });
          firstName = account.email.split("@")[0];
        }
      }

      // Store user data with proper name and profile image
      const userData = {
        id: account.id,
        entityId: account.entity_id, // The actual instructor/student ID for API calls
        email: account.email,
        firstName,
        lastName,
        role: account.entity_type as import("@/types").AccountRole,
        userType: detectedUserType as "student" | "instructor" | "admin",
        profileImage,
        onboardingCompletedAt: account.onboarding_completed_at || null,
      };

      await tokenManager.setUserData(userData);
      setAuthUser(userData);

      // Navigate to appropriate section
      if (detectedUserType === "student") {
        router.replace("/(student)/(tabs)");
      } else if (detectedUserType === "instructor") {
        router.replace("/(instructor)/(tabs)");
      } else {
        router.replace("/(admin)/(tabs)");
      }
    } catch (error) {
      // Get localized error message from backend
      const errorMessage = getErrorMessage(error);

      // Determine appropriate title based on error code from backend
      let alertTitle = t("common.error");
      if (isApiError(error)) {
        const errorCode = error.response?.data?.error;
        if (errorCode === "ROLE_MISMATCH") {
          alertTitle = t("auth.wrongAccountTypeTitle");
        } else if (errorCode === "INVALID_CREDENTIALS" || errorCode === "ACCOUNT_NOT_FOUND") {
          alertTitle = t("auth.loginFailed");
        } else if (errorCode === "ACCOUNT_DEACTIVATED") {
          alertTitle = t("auth.accountDeactivated");
        } else if (errorCode === "MOBILE_ACCESS_DISABLED") {
          alertTitle = t("auth.mobileAccessDisabledTitle");
        }
      }

      showError({ title: alertTitle, message: errorMessage });
      logger.security("Login failed", {
        email: data.email,
        userType,
        errorCode: isApiError(error) ? error.response?.data?.error : "UNKNOWN",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    router.push("/(auth)/forgot-password");
  };

  const handleBackToUserType = () => {
    Keyboard.dismiss();
    // Clear preference so index shows user type selection when it regains focus
    setUserTypePreference(null);
    // Navigate back to index. Index is in the back stack because it uses
    // router.push (not replace) when redirecting to login.
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  // Get title based on user type
  const getLoginTitle = () => {
    if (userType === "instructor") {
      return t("auth.instructorLogin");
    } else if (userType === "admin") {
      return t("auth.adminLogin");
    }
    return t("auth.studentLogin");
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Gradient Background */}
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
              {/* Back Button - Full Width */}
              <View style={styles.backButtonContainer}>
                <BackButton onPress={handleBackToUserType} />
              </View>

              {/* Centered Content Container */}
              <View style={styles.centeredContent}>
                {/* User Type Icon */}
                <Animated.View
                  style={[
                    styles.iconContainer,
                    {
                      opacity: logoFadeAnim,
                      transform: [{ scale: logoScaleAnim }],
                    },
                  ]}
                >
                  <View
                    style={[styles.iconBox, { backgroundColor: brandColors.primary.cyan + "20" }]}
                  >
                    {userType === "instructor" ? (
                      <ClipboardCheck size={40} color={brandColors.primary.cyan} />
                    ) : userType === "admin" ? (
                      <Settings size={40} color={brandColors.primary.cyan} />
                    ) : (
                      <GraduationCap size={40} color={brandColors.primary.cyan} />
                    )}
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
                    {getLoginTitle()}
                  </Text>
                  <Text
                    style={[styles.subtitleText, textStyles.body, { color: colors.textSecondary }]}
                  >
                    {t("auth.welcomeBack")}! {t("auth.enterCredentials")}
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

                  <Controller
                    control={control}
                    name="password"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <Input
                        label={t("auth.password")}
                        placeholder={t("auth.passwordPlaceholder")}
                        secureTextEntry
                        autoComplete="password"
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.password?.message}
                      />
                    )}
                  />

                  {/* Forgot Password */}
                  <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
                    <Text
                      style={[
                        textStyles.bodySmall,
                        { color: brandColors.primary.cyan, fontWeight: "500" },
                      ]}
                    >
                      {t("auth.forgotPassword")}
                    </Text>
                  </TouchableOpacity>

                  {/* Login Button */}
                  <View style={styles.loginButton}>
                    <Button
                      title={t("auth.loginButton")}
                      onPress={handleSubmit(onSubmit)}
                      loading={isLoading}
                      fullWidth
                    />
                  </View>

                  {/* Divider */}
                  <View style={styles.divider}>
                    <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                    <Text
                      style={[
                        textStyles.caption,
                        styles.dividerText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t("common.or").toUpperCase()}
                    </Text>
                    <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                  </View>

                  {/* Register Link - Disabled until register screen is implemented */}
                  {/* <View style={styles.registerLink}>
                  <Text style={[textStyles.body, { color: colors.textSecondary }]}>
                    {t("auth.noAccount") || "Sie haben noch kein Konto?"}{" "}
                  </Text>
                  <TouchableOpacity>
                    <Text style={[textStyles.body, { color: brandColors.primary.cyan, fontWeight: "600" }]}>
                      {t("auth.register") || "Registrieren"}
                    </Text>
                  </TouchableOpacity>
                </View> */}
                </Animated.View>

                {/* Footer */}
                <View style={styles.footer}>
                  <Text
                    style={[
                      textStyles.caption,
                      { color: colors.textTertiary, textAlign: "center", lineHeight: 18 },
                    ]}
                  >
                    {t("auth.termsNote")}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
      </SafeAreaView>
      <FeedbackModalComponent />
    </View>
  );
}

const useLoginStyles = createThemedStyles(() => ({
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
    paddingBottom: 32,
  },
  backButtonContainer: {
    marginTop: 8,
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  centeredContent: {
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
    flex: 1,
    paddingHorizontal: 20,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 20,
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
    marginBottom: 4,
  },
  subtitleText: {
    textAlign: "center",
  },
  formContainer: {
    flex: 1,
    marginTop: 20,
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginBottom: 20,
    marginTop: -4,
  },
  loginButton: {
    marginBottom: 20,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    marginHorizontal: 12,
    fontWeight: "500",
  },
  registerLink: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  footer: {
    marginTop: "auto",
    paddingTop: 20,
  },
}));
