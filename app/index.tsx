/**
 * Entry Point Screen
 * Handles user type selection or redirects to appropriate section
 */

import { useEffect, useRef } from "react";
import { View, Text, Pressable, ActivityIndicator, Animated } from "react-native";
import { router, useRootNavigationState } from "expo-router";
import { useAtom, useAtomValue } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { User, CheckCircle, ChevronRight } from "lucide-react-native";

import { useTheme } from "@/hooks/useTheme";
import { useTranslation } from "@/i18n";
import {
  isAuthenticatedAtom,
  authLoadingAtom,
  authUserAtom,
  userTypePreferenceAtom,
} from "@/store";
import { iconSizes } from "@/theme";
import { colors as brandColors } from "@/theme/colors";
import { ANIMATION_DURATION, ANIMATION_EASING, SCALE, STAGGER_DELAY } from "@/utils/animations";
import { BrandLogo } from "@/components/ui";

export default function IndexScreen() {
  const { colors } = useTheme();
  const { t } = useTranslation();

  // Check if navigation is ready
  const rootNavigationState = useRootNavigationState();
  const navigationReady =
    rootNavigationState?.key !== null && rootNavigationState?.key !== undefined;

  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const isLoading = useAtomValue(authLoadingAtom);
  const user = useAtomValue(authUserAtom);
  const [userTypePreference, setUserTypePreference] = useAtom(userTypePreferenceAtom);

  // Animation values - smooth staggered enter
  const logoFadeAnim = useRef(new Animated.Value(0)).current;
  const logoSlideAnim = useRef(new Animated.Value(20)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(20)).current;
  const studentCardFadeAnim = useRef(new Animated.Value(0)).current;
  const studentCardSlideAnim = useRef(new Animated.Value(20)).current;
  const instructorCardFadeAnim = useRef(new Animated.Value(0)).current;
  const instructorCardSlideAnim = useRef(new Animated.Value(20)).current;
  const footerFadeAnim = useRef(new Animated.Value(0)).current;
  const studentScaleAnim = useRef(new Animated.Value(1)).current;
  const instructorScaleAnim = useRef(new Animated.Value(1)).current;

  // Run smooth staggered entrance animations
  // Uses STAGGER_DELAY (150ms) between each item for consistent app-wide timing
  // Animation refs are stable (from useRef) and don't need to be in deps
  useEffect(() => {
    if (!isLoading && navigationReady && !userTypePreference) {
      const animationConfig = {
        duration: ANIMATION_DURATION.entrance, // 400ms for visible transitions
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      };

      // Logo animation - item 1
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(logoFadeAnim, { toValue: 1, ...animationConfig }),
          Animated.timing(logoSlideAnim, { toValue: 0, ...animationConfig }),
        ]).start();
      }, STAGGER_DELAY * 0);

      // Title animation - item 2
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(titleFadeAnim, { toValue: 1, ...animationConfig }),
          Animated.timing(titleSlideAnim, { toValue: 0, ...animationConfig }),
        ]).start();
      }, STAGGER_DELAY * 1);

      // Student card animation - item 3
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(studentCardFadeAnim, { toValue: 1, ...animationConfig }),
          Animated.timing(studentCardSlideAnim, { toValue: 0, ...animationConfig }),
        ]).start();
      }, STAGGER_DELAY * 2);

      // Instructor card animation - item 4
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(instructorCardFadeAnim, { toValue: 1, ...animationConfig }),
          Animated.timing(instructorCardSlideAnim, { toValue: 0, ...animationConfig }),
        ]).start();
      }, STAGGER_DELAY * 3);

      // Footer text animation - item 5
      setTimeout(() => {
        Animated.timing(footerFadeAnim, { toValue: 1, ...animationConfig }).start();
      }, STAGGER_DELAY * 4);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, navigationReady, userTypePreference]);

  useEffect(() => {
    // Wait for navigation to be ready and auth to finish loading
    if (!navigationReady || isLoading) return;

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
  }, [navigationReady, isAuthenticated, isLoading, user, userTypePreference]);

  const handlePressIn = (scaleAnim: Animated.Value) => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = (scaleAnim: Animated.Value) => {
    Animated.timing(scaleAnim, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handleUserTypeSelect = (type: "student" | "instructor") => {
    setUserTypePreference(type);
    router.push("/(auth)/login");
  };

  // Show loading while auth is loading or navigation is not ready
  if (isLoading || !navigationReady) {
    return (
      <View
        className="flex-1 justify-center items-center"
        style={{ backgroundColor: colors.background }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Show user type selection
  return (
    <View className="flex-1" style={{ backgroundColor: colors.background }}>
      <SafeAreaView className="flex-1 px-5">
        {/* Logo with Brand Text */}
        <Animated.View
          className="items-center mt-32 mb-6"
          style={{
            opacity: logoFadeAnim,
            transform: [{ translateY: logoSlideAnim }],
          }}
        >
          <BrandLogo size="lg" showText showTagline={false} />
        </Animated.View>

        {/* Title */}
        <Animated.View
          className="items-center mb-8"
          style={{
            opacity: titleFadeAnim,
            transform: [{ translateY: titleSlideAnim }],
          }}
        >
          <Text className="text-center mb-1 text-4xl font-bold" style={{ color: colors.text }}>
            {t("userType.title")}
          </Text>
          <Text className="text-center text-base" style={{ color: colors.textSecondary }}>
            {t("userType.subtitle")}
          </Text>
        </Animated.View>

        {/* User Type Cards */}
        <View className="gap-4 mt-10">
          {/* Student Card */}
          <Pressable
            onPress={() => handleUserTypeSelect("student")}
            onPressIn={() => handlePressIn(studentScaleAnim)}
            onPressOut={() => handlePressOut(studentScaleAnim)}
          >
            <Animated.View
              className="flex-row items-center p-5 rounded-lg shadow-sm"
              style={{
                backgroundColor: colors.card,
                opacity: studentCardFadeAnim,
                transform: [{ translateY: studentCardSlideAnim }, { scale: studentScaleAnim }],
              }}
            >
              <View
                className="w-12 h-12 rounded-xl items-center justify-center"
                style={{ backgroundColor: brandColors.primary.cyan + "20" }}
              >
                <User size={iconSizes.lg} color={brandColors.primary.cyan} />
              </View>
              <View className="flex-1 ml-3">
                <Text className="mb-0.5 text-lg font-semibold" style={{ color: colors.text }}>
                  {t("userType.student")}
                </Text>
                <Text className="text-sm" style={{ color: colors.textSecondary }}>
                  {t("userType.studentDesc")}
                </Text>
              </View>
              <ChevronRight size={iconSizes.md} color={colors.textSecondary} />
            </Animated.View>
          </Pressable>

          {/* Instructor Card */}
          <Pressable
            onPress={() => handleUserTypeSelect("instructor")}
            onPressIn={() => handlePressIn(instructorScaleAnim)}
            onPressOut={() => handlePressOut(instructorScaleAnim)}
          >
            <Animated.View
              className="flex-row items-center p-5 rounded-lg shadow-sm"
              style={{
                backgroundColor: colors.card,
                opacity: instructorCardFadeAnim,
                transform: [
                  { translateY: instructorCardSlideAnim },
                  { scale: instructorScaleAnim },
                ],
              }}
            >
              <View
                className="w-12 h-12 rounded-xl items-center justify-center"
                style={{ backgroundColor: brandColors.primary.navy + "15" }}
              >
                <CheckCircle size={iconSizes.lg} color={brandColors.primary.navy} />
              </View>
              <View className="flex-1 ml-3">
                <Text className="mb-0.5 text-lg font-semibold" style={{ color: colors.text }}>
                  {t("userType.instructor")}
                </Text>
                <Text className="text-sm" style={{ color: colors.textSecondary }}>
                  {t("userType.instructorDesc")}
                </Text>
              </View>
              <ChevronRight size={iconSizes.md} color={colors.textSecondary} />
            </Animated.View>
          </Pressable>
        </View>

        {/* Footer Note */}
        <Animated.View
          className="absolute bottom-8 left-5 right-5 items-center"
          style={{ opacity: footerFadeAnim }}
        >
          <Text className="text-center text-xs" style={{ color: colors.textTertiary }}>
            {t("userType.changeNote")}
          </Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}
