/**
 * Entry Point Screen
 * Handles user type selection or redirects to appropriate section
 */

import { useEffect } from "react";
import { View, Text, StyleSheet, Image, Pressable, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { useAtom, useAtomValue } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { GraduationCap, Car } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import {
  isAuthenticatedAtom,
  authLoadingAtom,
  authUserAtom,
  userTypePreferenceAtom,
} from "@/store";
import { spacing, borderRadius, textStyles, iconSizes, shadows } from "@/theme";

export default function IndexScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const isLoading = useAtomValue(authLoadingAtom);
  const user = useAtomValue(authUserAtom);
  const [userTypePreference, setUserTypePreference] = useAtom(userTypePreferenceAtom);

  useEffect(() => {
    if (isLoading) return;

    // If authenticated, redirect to appropriate section
    if (isAuthenticated && user) {
      if (user.userType === "student") {
        router.replace("/(student)");
      } else {
        router.replace("/(instructor)");
      }
      return;
    }

    // If not authenticated but has preference, go to login
    if (userTypePreference && !isAuthenticated) {
      router.replace("/(auth)/login");
    }
  }, [isAuthenticated, isLoading, user, userTypePreference]);

  const handleUserTypeSelect = (type: "student" | "instructor") => {
    setUserTypePreference(type);
    router.replace("/(auth)/login");
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Show user type selection
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Logo */}
      <View style={styles.logoContainer}>
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </View>

      {/* Title */}
      <View style={styles.titleContainer}>
        <Text style={[styles.title, { color: colors.text }]}>{t("userType.title")}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          {t("userType.subtitle")}
        </Text>
      </View>

      {/* User Type Cards */}
      <View style={styles.cardsContainer}>
        {/* Student Card */}
        <Pressable
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
            shadows.md,
            pressed && styles.cardPressed,
          ]}
          onPress={() => handleUserTypeSelect("student")}
        >
          <View style={[styles.iconContainer, { backgroundColor: colors.primary + "15" }]}>
            <GraduationCap size={iconSizes["2xl"]} color={colors.primary} />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t("userType.student")}</Text>
          <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
            {t("userType.studentDesc")}
          </Text>
        </Pressable>

        {/* Instructor Card */}
        <Pressable
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
            shadows.md,
            pressed && styles.cardPressed,
          ]}
          onPress={() => handleUserTypeSelect("instructor")}
        >
          <View style={[styles.iconContainer, { backgroundColor: colors.secondary + "15" }]}>
            <Car size={iconSizes["2xl"]} color={colors.secondary} />
          </View>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t("userType.instructor")}</Text>
          <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
            {t("userType.instructorDesc")}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.base,
  },
  logoContainer: {
    alignItems: "center",
    marginTop: spacing["4xl"],
    marginBottom: spacing["2xl"],
  },
  logo: {
    width: 120,
    height: 120,
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: spacing["3xl"],
  },
  title: {
    ...textStyles.h2,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...textStyles.body,
    textAlign: "center",
  },
  cardsContainer: {
    flex: 1,
    gap: spacing.base,
  },
  card: {
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    alignItems: "center",
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.base,
  },
  cardTitle: {
    ...textStyles.h4,
    marginBottom: spacing.xs,
  },
  cardDescription: {
    ...textStyles.bodySmall,
    textAlign: "center",
  },
});
