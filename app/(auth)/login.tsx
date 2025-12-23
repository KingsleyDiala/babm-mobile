/**
 * Login Screen
 * Email/password authentication with biometric support
 */

import { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { router } from "expo-router";
import { useAtomValue, useSetAtom } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Lock, Fingerprint, ChevronLeft } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import { Button, Input } from "@/components/ui";
import { userTypePreferenceAtom, setAuthUserAtom } from "@/store";
import { spacing, textStyles, iconSizes, borderRadius } from "@/theme";

// Validation schema
const loginSchema = z.object({
  email: z.string().email("Ungültige E-Mail-Adresse"),
  password: z.string().min(1, "Passwort ist erforderlich"),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const userType = useAtomValue(userTypePreferenceAtom);
  const setAuthUser = useSetAtom(setAuthUserAtom);

  const [isLoading, setIsLoading] = useState(false);
  const [biometricAvailable] = useState(false); // TODO: Check biometric availability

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
      // TODO: Replace with actual API call
      // Simulating API call
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Mock user data - replace with actual API response
      const mockUser = {
        id: "1",
        email: data.email,
        firstName: "Max",
        lastName: "Mustermann",
        role: userType === "student" ? "STUDENT" : "DRIVING_INSTRUCTOR",
        userType: userType || "student",
      };

      setAuthUser(mockUser as Parameters<typeof setAuthUser>[0]);

      // Navigate to appropriate section
      if (userType === "student") {
        router.replace("/(student)");
      } else {
        router.replace("/(instructor)");
      }
    } catch (error) {
      // TODO: Handle error
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    // TODO: Implement biometric login
  };

  const handleForgotPassword = () => {
    router.push("/(auth)/forgot-password");
  };

  const handleBackToUserType = () => {
    router.back();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back Button */}
          <TouchableOpacity style={styles.backButton} onPress={handleBackToUserType}>
            <ChevronLeft size={iconSizes.base} color={colors.text} />
            <Text style={[styles.backText, { color: colors.text }]}>{t("common.back")}</Text>
          </TouchableOpacity>

          {/* Logo */}
          <View style={styles.logoContainer}>
            <Image
              source={require("../../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          {/* Title */}
          <View style={styles.titleContainer}>
            <Text style={[styles.title, { color: colors.text }]}>{t("auth.welcomeBack")}</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t("auth.enterCredentials")}
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t("auth.email")}
                  placeholder="name@email.de"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  leftIcon={<Mail size={iconSizes.md} color={colors.textSecondary} />}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label={t("auth.password")}
                  placeholder="••••••••"
                  secureTextEntry
                  autoComplete="password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  leftIcon={<Lock size={iconSizes.md} color={colors.textSecondary} />}
                />
              )}
            />

            {/* Forgot Password */}
            <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotPassword}>
              <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
                {t("auth.forgotPassword")}
              </Text>
            </TouchableOpacity>

            {/* Login Button */}
            <Button
              title={t("auth.loginButton")}
              onPress={handleSubmit(onSubmit)}
              loading={isLoading}
              fullWidth
              style={styles.loginButton}
            />

            {/* Biometric Login */}
            {biometricAvailable && (
              <>
                <View style={styles.divider}>
                  <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                  <Text style={[styles.dividerText, { color: colors.textSecondary }]}>
                    {t("common.or")}
                  </Text>
                  <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
                </View>

                <Button
                  title={t("auth.biometricLogin")}
                  onPress={handleBiometricLogin}
                  variant="outline"
                  fullWidth
                  leftIcon={<Fingerprint size={iconSizes.md} color={colors.primary} />}
                />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.base,
    paddingBottom: spacing["2xl"],
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    marginTop: spacing.sm,
    alignSelf: "flex-start",
  },
  backText: {
    ...textStyles.body,
    marginLeft: spacing.xs,
  },
  logoContainer: {
    alignItems: "center",
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  logo: {
    width: 100,
    height: 100,
  },
  titleContainer: {
    marginBottom: spacing["2xl"],
  },
  title: {
    ...textStyles.h2,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...textStyles.body,
    textAlign: "center",
  },
  form: {
    flex: 1,
  },
  forgotPassword: {
    alignSelf: "flex-end",
    marginBottom: spacing.xl,
    marginTop: -spacing.sm,
  },
  forgotPasswordText: {
    ...textStyles.bodySmall,
    fontWeight: "500",
  },
  loginButton: {
    marginBottom: spacing.base,
  },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: spacing.xl,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    ...textStyles.caption,
    marginHorizontal: spacing.base,
  },
});
