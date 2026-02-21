/**
 * Entry Point Screen
 * Handles user type selection or redirects to appropriate section
 * Glassmorphism design with gradient background and frosted-glass cards
 */

import { useEffect, useRef, useCallback } from "react";
import { View, Text, Pressable, ActivityIndicator, Animated, StyleSheet } from "react-native";
import { router, useRootNavigationState, useFocusEffect } from "expo-router";
import { useAtom, useAtomValue } from "jotai";
import { SafeAreaView } from "react-native-safe-area-context";
import { GraduationCap, ClipboardCheck, ShieldCheck, ArrowRight } from "lucide-react-native";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";

import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import {
  isAuthenticatedAtom,
  authLoadingAtom,
  authUserAtom,
  userTypePreferenceAtom,
} from "@/store";
import { ANIMATION_DURATION, ANIMATION_EASING, SCALE, STAGGER_DELAY } from "@/utils/animations";
import { BrandLogo, GradientBackground } from "@/components/ui";

// Accent colors for each user type
const ACCENT_COLORS = {
  student: "#00A8CC",
  instructor: "#003D82",
  admin: "#7C3AED",
} as const;

export default function IndexScreen() {
  const { colors, isDark } = useStyles();
  const { t } = useTranslation();

  // Check if navigation is ready
  const rootNavigationState = useRootNavigationState();
  const navigationReady =
    rootNavigationState?.key !== null && rootNavigationState?.key !== undefined;

  const isAuthenticated = useAtomValue(isAuthenticatedAtom);
  const isLoading = useAtomValue(authLoadingAtom);
  const user = useAtomValue(authUserAtom);
  const [userTypePreference, setUserTypePreference] = useAtom(userTypePreferenceAtom);

  // Track whether we've already auto-redirected to login.
  // Prevents double-push and allows detecting back-navigation from login.
  const hasRedirected = useRef(false);

  // Animation values - smooth staggered enter
  const logoFadeAnim = useRef(new Animated.Value(0)).current;
  const logoSlideAnim = useRef(new Animated.Value(20)).current;
  const titleFadeAnim = useRef(new Animated.Value(0)).current;
  const titleSlideAnim = useRef(new Animated.Value(20)).current;
  const studentCardFadeAnim = useRef(new Animated.Value(0)).current;
  const studentCardSlideAnim = useRef(new Animated.Value(20)).current;
  const instructorCardFadeAnim = useRef(new Animated.Value(0)).current;
  const instructorCardSlideAnim = useRef(new Animated.Value(20)).current;
  const adminCardFadeAnim = useRef(new Animated.Value(0)).current;
  const adminCardSlideAnim = useRef(new Animated.Value(20)).current;
  const footerFadeAnim = useRef(new Animated.Value(0)).current;
  const studentScaleAnim = useRef(new Animated.Value(1)).current;
  const instructorScaleAnim = useRef(new Animated.Value(1)).current;
  const adminScaleAnim = useRef(new Animated.Value(1)).current;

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

      // Admin card animation - item 5
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(adminCardFadeAnim, { toValue: 1, ...animationConfig }),
          Animated.timing(adminCardSlideAnim, { toValue: 0, ...animationConfig }),
        ]).start();
      }, STAGGER_DELAY * 4);

      // Footer text animation - item 6
      setTimeout(() => {
        Animated.timing(footerFadeAnim, { toValue: 1, ...animationConfig }).start();
      }, STAGGER_DELAY * 5);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, navigationReady, userTypePreference]);

  // Redirect to login when not authenticated but have a user type preference.
  // Uses useEffect (not useFocusEffect) because after AuthGuard's resetRoot(),
  // the focus event does NOT re-fire for the reused index screen component.
  // The 150ms delay ensures AuthGuard's resetRoot (which fires in the same effect
  // cycle but ~10ms later) completes before we push, preventing the resetRoot from
  // undoing our navigation. The cleanup cancels the timeout if deps change.
  useEffect(() => {
    if (!navigationReady || isLoading || isAuthenticated) return;
    if (userTypePreference && !hasRedirected.current) {
      const timeout = setTimeout(() => {
        if (!hasRedirected.current) {
          hasRedirected.current = true;
          router.push("/(auth)/login");
        }
      }, 150);
      return () => clearTimeout(timeout);
    }
    return undefined;
  }, [navigationReady, isLoading, isAuthenticated, userTypePreference]);

  // Handle authenticated redirects and back-navigation from login.
  // Uses useFocusEffect so navigation only dispatches when this screen is focused —
  // prevents issues when index is in the back stack (e.g., after login pushes to dashboard).
  useFocusEffect(
    useCallback(() => {
      // Wait for navigation to be ready and auth to finish loading
      if (!navigationReady || isLoading) return undefined;

      // If authenticated, redirect to appropriate section
      // Small delay prevents navigation race conditions during route mounting
      if (isAuthenticated && user) {
        const timeout = setTimeout(() => {
          if (user.userType === "student") {
            router.replace("/(student)/(tabs)" as never);
          } else if (user.userType === "instructor") {
            router.replace("/(instructor)/(tabs)" as never);
          } else {
            router.replace("/(admin)/(tabs)" as never);
          }
        }, 100);
        return () => clearTimeout(timeout);
      }

      // Returning from login (via back button or swipe gesture):
      // Clear preference so user type selection shows with entrance animations.
      if (hasRedirected.current) {
        hasRedirected.current = false;
        setUserTypePreference(null);
      }

      return undefined;
    }, [navigationReady, isLoading, isAuthenticated, user, setUserTypePreference])
  );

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

  const handleUserTypeSelect = (type: "student" | "instructor" | "admin") => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    hasRedirected.current = true;
    setUserTypePreference(type);
    router.push("/(auth)/login");
  };

  // Glass card styles based on theme
  const glassBackground = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(255, 255, 255, 0.75)";

  // Show loading only while auth is loading
  // When auth is done loading but navigation isn't ready yet, return null to prevent
  // visible loading state during logout transitions
  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // If navigation isn't ready yet, return null to prevent flicker
  // This handles the brief moment during logout when auth is cleared but navigation is transitioning
  if (!navigationReady) {
    return null;
  }

  // Show spinner while auto-redirecting to login (prevents flash of user type selection
  // when returning user or post-logout redirect pushes to login screen)
  if (!isAuthenticated && userTypePreference) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Render a glass card
  const renderGlassCard = (config: {
    type: "student" | "instructor" | "admin";
    icon: React.ReactNode;
    accentColor: string;
    fadeAnim: Animated.Value;
    slideAnim: Animated.Value;
    scaleAnim: Animated.Value;
  }) => {
    const { type, icon, accentColor, fadeAnim, slideAnim, scaleAnim } = config;
    return (
      <Pressable
        onPress={() => handleUserTypeSelect(type)}
        onPressIn={() => handlePressIn(scaleAnim)}
        onPressOut={() => handlePressOut(scaleAnim)}
      >
        <Animated.View
          style={[
            styles.glassCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
            },
          ]}
        >
          {/* Glass background */}
          <BlurView
            intensity={isDark ? 20 : 40}
            tint={isDark ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
          />
          {/* Semi-transparent overlay for consistent look */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: glassBackground,
                borderRadius: 16,
              },
            ]}
          />
          {/* Left accent stripe */}
          <View style={[styles.accentStripe, { backgroundColor: accentColor }]} />
          {/* Card content */}
          <View style={styles.glassCardInner}>
            <View style={[styles.iconCircle, { backgroundColor: accentColor + "18" }]}>{icon}</View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t(`userType.${type}`)}
              </Text>
              <Text style={[styles.cardDescription, { color: colors.textSecondary }]}>
                {t(`userType.${type}Desc`)}
              </Text>
            </View>
            <View style={[styles.arrowCircle, { backgroundColor: accentColor + "12" }]}>
              <ArrowRight size={18} color={accentColor} />
            </View>
          </View>
        </Animated.View>
      </Pressable>
    );
  };

  // Show user type selection
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <GradientBackground />

      <SafeAreaView style={styles.safeArea}>
        {/* Logo with Brand Text */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoFadeAnim,
              transform: [{ translateY: logoSlideAnim }],
            },
          ]}
        >
          <BrandLogo size="lg" showText showTagline={false} />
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
          <Text style={[styles.title, { color: colors.text }]}>{t("userType.title")}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t("userType.subtitle")}
          </Text>
        </Animated.View>

        {/* User Type Cards */}
        <View style={styles.cardsContainer}>
          {renderGlassCard({
            type: "student",
            accentColor: ACCENT_COLORS.student,
            icon: <GraduationCap size={26} color={ACCENT_COLORS.student} />,
            fadeAnim: studentCardFadeAnim,
            slideAnim: studentCardSlideAnim,
            scaleAnim: studentScaleAnim,
          })}

          {renderGlassCard({
            type: "instructor",
            accentColor: ACCENT_COLORS.instructor,
            icon: <ClipboardCheck size={26} color={ACCENT_COLORS.instructor} />,
            fadeAnim: instructorCardFadeAnim,
            slideAnim: instructorCardSlideAnim,
            scaleAnim: instructorScaleAnim,
          })}

          {renderGlassCard({
            type: "admin",
            accentColor: ACCENT_COLORS.admin,
            icon: <ShieldCheck size={26} color={ACCENT_COLORS.admin} />,
            fadeAnim: adminCardFadeAnim,
            slideAnim: adminCardSlideAnim,
            scaleAnim: adminScaleAnim,
          })}
        </View>

        {/* Footer Note */}
        <Animated.View style={[styles.footer, { opacity: footerFadeAnim }]}>
          <Text style={[styles.footerText, { color: colors.textTertiary }]}>
            {t("userType.changeNote")}
          </Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 24,
    maxWidth: 500,
    width: "100%",
    alignSelf: "center",
  },
  logoContainer: {
    alignItems: "center",
    marginTop: 100,
    marginBottom: 20,
  },
  titleContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  title: {
    textAlign: "center",
    marginBottom: 6,
    fontSize: 32,
    fontWeight: "bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    textAlign: "center",
    fontSize: 16,
    lineHeight: 22,
  },
  cardsContainer: {
    gap: 14,
    marginTop: 36,
  },
  glassCard: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  accentStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  glassCardInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 18,
    paddingLeft: 20,
    paddingRight: 16,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cardContent: {
    flex: 1,
    marginLeft: 14,
  },
  cardTitle: {
    marginBottom: 3,
    fontSize: 17,
    fontWeight: "600",
    letterSpacing: -0.2,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 18,
  },
  arrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  footer: {
    position: "absolute",
    bottom: 32,
    left: 24,
    right: 24,
    alignItems: "center",
  },
  footerText: {
    textAlign: "center",
    fontSize: 12,
  },
});
