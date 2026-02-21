/**
 * AppOnboarding Component
 * Full-screen paged onboarding overlay shown on first login.
 * Supports role-specific content with horizontal swipe navigation.
 *
 * Features:
 * - Full-screen animated overlay
 * - Horizontal page swiping with pagingEnabled
 * - Step indicator dots
 * - Skip button + Next / Get Started button
 * - Haptic feedback on page changes
 * - Staggered entrance animations per page
 * - Dark mode support
 */

import { useState, useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  ScrollView,
  useWindowDimensions,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight } from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { OnboardingPage, type OnboardingPageData } from "./OnboardingPage";
import { OnboardingDots } from "./OnboardingDots";
import { useTranslation } from "@/i18n";
import { createThemedStyles, spacing, borderRadius, primary } from "@/styles";
import { ANIMATION_DURATION, ANIMATION_EASING, SCALE } from "@/utils/animations";

interface AppOnboardingProps {
  visible: boolean;
  onComplete: () => void;
  pages: OnboardingPageData[];
}

export function AppOnboarding({ visible, onComplete, pages }: AppOnboardingProps) {
  const { t } = useTranslation();
  const styles = useOnboardingStyles();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [currentPage, setCurrentPage] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  const totalPages = pages.length;
  const isLastPage = currentPage === totalPages - 1;

  // Animate in/out
  useEffect(() => {
    if (visible) {
      setCurrentPage(0);
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim]);

  const handleDismiss = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: ANIMATION_DURATION.fast,
      easing: ANIMATION_EASING.accelerate,
      useNativeDriver: true,
    }).start(() => {
      onComplete();
    });
  }, [fadeAnim, onComplete]);

  const handleNext = useCallback(() => {
    if (isLastPage) {
      handleDismiss();
    } else {
      Haptics.selectionAsync();
      const nextPage = currentPage + 1;
      scrollViewRef.current?.scrollTo({ x: nextPage * width, animated: true });
      setCurrentPage(nextPage);
    }
  }, [isLastPage, currentPage, width, handleDismiss]);

  const handleSkip = useCallback(() => {
    Haptics.selectionAsync();
    handleDismiss();
  }, [handleDismiss]);

  const handleScroll = useCallback(
    (event: { nativeEvent: { contentOffset: { x: number } } }) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const page = Math.round(offsetX / width);
      if (page !== currentPage && page >= 0 && page < totalPages) {
        Haptics.selectionAsync();
        setCurrentPage(page);
      }
    },
    [currentPage, width, totalPages]
  );

  const handlePressIn = useCallback(() => {
    Animated.timing(buttonScale, {
      toValue: SCALE.pressed,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [buttonScale]);

  const handlePressOut = useCallback(() => {
    Animated.timing(buttonScale, {
      toValue: SCALE.normal,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [buttonScale]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: fadeAnim,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <StatusBar barStyle="dark-content" />

      {/* Skip button */}
      <View style={styles.header}>
        <Pressable
          onPress={handleSkip}
          style={({ pressed }) => [styles.skipButton, pressed && styles.buttonPressed]}
          accessibilityRole="button"
          accessibilityLabel={t("onboarding.common.skip")}
          hitSlop={16}
        >
          <Text style={styles.skipText}>{t("onboarding.common.skip")}</Text>
        </Pressable>
      </View>

      {/* Pages */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
        bounces={false}
        style={styles.scrollView}
      >
        {pages.map((page, index) => (
          <OnboardingPage key={index} page={page} isActive={index === currentPage} />
        ))}
      </ScrollView>

      {/* Footer: dots + button */}
      <View style={styles.footer}>
        <OnboardingDots total={totalPages} current={currentPage} />

        <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
          <Pressable
            onPress={handleNext}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={styles.nextButton}
            accessibilityRole="button"
            accessibilityLabel={
              isLastPage ? t("onboarding.common.getStarted") : t("onboarding.common.next")
            }
          >
            <Text style={styles.nextButtonText}>
              {isLastPage ? t("onboarding.common.getStarted") : t("onboarding.common.next")}
            </Text>
            {!isLastPage && <ChevronRight size={18} color="#FFFFFF" />}
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const useOnboardingStyles = createThemedStyles((colors) => ({
  overlay: {
    ...({ position: "absolute" } as const),
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    zIndex: 1000,
  },
  header: {
    flexDirection: "row" as const,
    justifyContent: "flex-end" as const,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
  },
  skipButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.lg,
  },
  skipText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: "500" as const,
  },
  scrollView: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[4],
    alignItems: "center" as const,
    gap: spacing[5],
  },
  nextButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: primary.DEFAULT,
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[8],
    borderRadius: borderRadius.xl,
    gap: spacing[1],
    minWidth: 200,
  },
  nextButtonText: {
    fontSize: 17,
    color: "#FFFFFF",
    fontWeight: "600" as const,
  },
  buttonPressed: {
    opacity: 0.7,
  },
}));
