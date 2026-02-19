/**
 * OnboardingPage Component
 * A single page within the onboarding flow.
 * Displays a large icon, title, subtitle, and feature list.
 */

import { useRef, useEffect } from "react";
import { View, Text, Animated, useWindowDimensions } from "react-native";
import type { LucideIcon } from "lucide-react-native";

import { createThemedStyles, useStyles, spacing, borderRadius, primary } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

export interface OnboardingFeature {
  icon: LucideIcon;
  text: string;
}

export interface OnboardingPageData {
  icon: LucideIcon;
  iconColor?: string;
  title: string;
  subtitle: string;
  features: OnboardingFeature[];
}

interface OnboardingPageProps {
  page: OnboardingPageData;
  isActive: boolean;
}

export function OnboardingPage({ page, isActive }: OnboardingPageProps) {
  const styles = usePageStyles();
  const { colors } = useStyles();
  const { width } = useWindowDimensions();

  // Staggered entrance animations
  const iconAnim = useRef(new Animated.Value(0)).current;
  const titleAnim = useRef(new Animated.Value(0)).current;
  const subtitleAnim = useRef(new Animated.Value(0)).current;
  const featuresAnim = useRef(new Animated.Value(0)).current;

  const iconSlide = useRef(new Animated.Value(20)).current;
  const titleSlide = useRef(new Animated.Value(20)).current;
  const subtitleSlide = useRef(new Animated.Value(20)).current;
  const featuresSlide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (isActive) {
      // Reset values
      iconAnim.setValue(0);
      titleAnim.setValue(0);
      subtitleAnim.setValue(0);
      featuresAnim.setValue(0);
      iconSlide.setValue(20);
      titleSlide.setValue(20);
      subtitleSlide.setValue(20);
      featuresSlide.setValue(20);

      // Staggered entrance
      const delay = STAGGER_DELAY;
      const duration = ANIMATION_DURATION.entrance;
      const easing = ANIMATION_EASING.decelerate;

      Animated.stagger(delay, [
        Animated.parallel([
          Animated.timing(iconAnim, {
            toValue: 1,
            duration,
            easing,
            useNativeDriver: true,
          }),
          Animated.timing(iconSlide, {
            toValue: 0,
            duration,
            easing,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(titleAnim, {
            toValue: 1,
            duration,
            easing,
            useNativeDriver: true,
          }),
          Animated.timing(titleSlide, {
            toValue: 0,
            duration,
            easing,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(subtitleAnim, {
            toValue: 1,
            duration,
            easing,
            useNativeDriver: true,
          }),
          Animated.timing(subtitleSlide, {
            toValue: 0,
            duration,
            easing,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(featuresAnim, {
            toValue: 1,
            duration,
            easing,
            useNativeDriver: true,
          }),
          Animated.timing(featuresSlide, {
            toValue: 0,
            duration,
            easing,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [
    isActive,
    iconAnim,
    titleAnim,
    subtitleAnim,
    featuresAnim,
    iconSlide,
    titleSlide,
    subtitleSlide,
    featuresSlide,
  ]);

  const Icon = page.icon;
  const iconColor = page.iconColor || colors.primary;

  return (
    <View style={[styles.page, { width }]}>
      <View style={styles.content}>
        {/* Large icon */}
        <Animated.View
          style={[
            styles.iconContainer,
            { opacity: iconAnim, transform: [{ translateY: iconSlide }] },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: `${iconColor}15` }]}>
            <Icon size={48} color={iconColor} />
          </View>
        </Animated.View>

        {/* Title */}
        <Animated.Text
          style={[styles.title, { opacity: titleAnim, transform: [{ translateY: titleSlide }] }]}
        >
          {page.title}
        </Animated.Text>

        {/* Subtitle */}
        <Animated.Text
          style={[
            styles.subtitle,
            { opacity: subtitleAnim, transform: [{ translateY: subtitleSlide }] },
          ]}
        >
          {page.subtitle}
        </Animated.Text>

        {/* Features */}
        <Animated.View
          style={[
            styles.featureList,
            { opacity: featuresAnim, transform: [{ translateY: featuresSlide }] },
          ]}
        >
          {page.features.map((feature, index) => {
            const FeatureIcon = feature.icon;
            return (
              <View key={index} style={styles.featureItem}>
                <View style={styles.featureIconWrapper}>
                  <FeatureIcon size={20} color={iconColor} />
                </View>
                <Text style={styles.featureText}>{feature.text}</Text>
              </View>
            );
          })}
        </Animated.View>
      </View>
    </View>
  );
}

const usePageStyles = createThemedStyles((colors) => ({
  page: {
    flex: 1,
    justifyContent: "center" as const,
    paddingHorizontal: spacing[6],
  },
  content: {
    alignItems: "center" as const,
  },
  iconContainer: {
    marginBottom: spacing[6],
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  title: {
    fontSize: 26,
    fontWeight: "700" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginBottom: spacing[2],
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center" as const,
    lineHeight: 24,
    marginBottom: spacing[8],
    paddingHorizontal: spacing[4],
  },
  featureList: {
    gap: spacing[4],
    width: "100%" as const,
  },
  featureItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[3],
    paddingHorizontal: spacing[2],
  },
  featureIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    backgroundColor: `${primary.DEFAULT}12`,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  featureText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
    lineHeight: 22,
  },
}));
