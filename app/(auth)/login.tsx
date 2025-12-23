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
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useSetAtom, useAtom } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft, GraduationCap, ClipboardCheck } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { Button, Input, GradientBackground } from "@/components/ui";
import { userTypePreferenceAtom, setAuthUserAtom } from "@/store";
import { textStyles, iconSizes } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { apiClient, getErrorMessage, tokenManager } from "@/api";

// Validation schema type
type LoginFormData = {
  email: string;
  password: string;
};

export default function LoginScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [userType, setUserTypePreference] = useAtom(userTypePreferenceAtom);
  const setAuthUser = useSetAtom(setAuthUserAtom);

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
      // Call login API
      const response = await apiClient.post("/accounts/login", {
        email: data.email,
        password: data.password,
      });

      const { account } = response.data.data;

      // Block admin/staff accounts - they should use the web app
      const allowedTypes = ["STUDENT", "DRIVING_INSTRUCTOR"];
      if (!allowedTypes.includes(account.entity_type)) {
        Alert.alert(t("auth.adminNotAllowedTitle"), t("auth.adminNotAllowed"));
        return;
      }

      // For mobile apps, tokens should be returned in response body
      // The backend currently sets them as cookies which won't work for mobile
      // TODO: Backend needs to detect mobile client and return tokens in body
      // For now, we'll check if tokens are in the response
      const tokens = response.data.data.tokens;
      if (tokens?.accessToken && tokens?.refreshToken) {
        await tokenManager.setTokens(tokens.accessToken, tokens.refreshToken);
      }

      // Determine user type based on entity_type
      const detectedUserType = account.entity_type === "STUDENT" ? "student" : "instructor";

      // Store user data
      // Note: firstName/lastName need to be fetched from entity profile
      // For now, extract from email or set placeholder
      const emailName = account.email.split("@")[0];
      const userData = {
        id: account.id,
        email: account.email,
        firstName: emailName, // TODO: Fetch from entity profile
        lastName: "", // TODO: Fetch from entity profile
        role: account.entity_type as import("@/types").AccountRole,
        userType: detectedUserType as "student" | "instructor",
      };

      await tokenManager.setUserData(userData);
      setAuthUser(userData);

      // Navigate to appropriate section
      if (detectedUserType === "student") {
        router.replace("/(student)");
      } else {
        router.replace("/(instructor)");
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      Alert.alert(t("common.error"), errorMessage);
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    router.push("/(auth)/forgot-password");
  };

  const handleBackToUserType = () => {
    // Clear the preference so the user type selection shows again
    setUserTypePreference(null);
    Keyboard.dismiss();
    router.back();
  };

  const dismissKeyboard = () => {
    Keyboard.dismiss();
  };

  // Get title based on user type
  const getLoginTitle = () => {
    if (userType === "instructor") {
      return t("auth.instructorLogin");
    }
    return t("auth.studentLogin");
  };

  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      {/* Gradient Background */}
      <GradientBackground />

      <SafeAreaView className="flex-1">
        <TouchableWithoutFeedback onPress={dismissKeyboard}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            className="flex-1"
          >
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: 32 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Back Button */}
              <TouchableOpacity className="self-start mt-2 mb-3" onPress={handleBackToUserType}>
                <View
                  className="w-10 h-10 rounded-full items-center justify-center"
                  style={{ backgroundColor: colors.surface }}
                >
                  <ChevronLeft size={iconSizes.md} color={colors.text} />
                </View>
              </TouchableOpacity>

              {/* User Type Icon */}
              <Animated.View
                className="items-center mb-5"
                style={{
                  opacity: logoFadeAnim,
                  transform: [{ scale: logoScaleAnim }],
                }}
              >
                <View
                  className="w-20 h-20 rounded-lg items-center justify-center"
                  style={{ backgroundColor: brandColors.primary.cyan + "20" }}
                >
                  {userType === "instructor" ? (
                    <ClipboardCheck size={40} color={brandColors.primary.cyan} />
                  ) : (
                    <GraduationCap size={40} color={brandColors.primary.cyan} />
                  )}
                </View>
              </Animated.View>

              {/* Title */}
              <Animated.View
                className="items-center mb-6"
                style={{
                  opacity: titleFadeAnim,
                  transform: [{ translateY: titleSlideAnim }],
                }}
              >
                <Text className="text-center mb-1" style={[textStyles.h2, { color: colors.text }]}>
                  {getLoginTitle()}
                </Text>
                <Text
                  className="text-center"
                  style={[textStyles.body, { color: colors.textSecondary }]}
                >
                  {t("auth.welcomeBack")}! {t("auth.enterCredentials")}
                </Text>
              </Animated.View>

              {/* Form */}
              <Animated.View
                className="flex-1 mt-5"
                style={{
                  opacity: formFadeAnim,
                  transform: [{ translateY: formSlideAnim }],
                }}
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
                <TouchableOpacity onPress={handleForgotPassword} className="self-end mb-5 -mt-1">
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
                <View className="mb-5">
                  <Button
                    title={t("auth.loginButton")}
                    onPress={handleSubmit(onSubmit)}
                    loading={isLoading}
                    fullWidth
                  />
                </View>

                {/* Divider */}
                <View className="flex-row items-center mb-5">
                  <View className="flex-1 h-px" style={{ backgroundColor: colors.border }} />
                  <Text
                    style={[
                      textStyles.caption,
                      { color: colors.textSecondary, marginHorizontal: 12, fontWeight: "500" },
                    ]}
                  >
                    {t("common.or").toUpperCase()}
                  </Text>
                  <View className="flex-1 h-px" style={{ backgroundColor: colors.border }} />
                </View>

                {/* Register Link - Disabled until register screen is implemented */}
                {/* <View className="flex-row justify-center items-center mb-6">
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
              <View className="mt-auto pt-5">
                <Text
                  style={[
                    textStyles.caption,
                    { color: colors.textTertiary, textAlign: "center", lineHeight: 18 },
                  ]}
                >
                  {t("auth.termsNote")}
                </Text>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </TouchableWithoutFeedback>
      </SafeAreaView>
    </View>
  );
}
