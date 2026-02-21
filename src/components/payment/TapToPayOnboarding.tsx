/**
 * TapToPayOnboarding Component
 * Multi-step onboarding wizard for Tap to Pay auf dem iPhone.
 * Covers: introduction, how it works, PIN education, and T&C acceptance.
 * Required by Apple's TTPOi App Requirements v1.5 before first use.
 */

import { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import {
  Smartphone,
  Wifi,
  Shield,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Hash,
  ChevronRight,
  ExternalLink,
  UserX,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";

import { BottomSheet } from "@/components/ui";
import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles, spacing, borderRadius, primary } from "@/styles";

// Enable LayoutAnimation on Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Stripe Terminal Terms URL
const STRIPE_TERMINAL_TERMS_URL = "https://stripe.com/legal/terminal";

// Step definitions
// Apple TTPOi requirement 4.1: Education must come AFTER Terms & Conditions acceptance
type OnboardingStep = "welcome" | "terms" | "howItWorks" | "pinEducation";
const STEPS: OnboardingStep[] = ["welcome", "terms", "howItWorks", "pinEducation"];
const TOTAL_STEPS = STEPS.length;

// Spring animation config matching app patterns
const SPRING_CONFIG = {
  duration: 350,
  create: {
    type: LayoutAnimation.Types.spring,
    springDamping: 0.8,
    property: LayoutAnimation.Properties.opacity,
  },
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  delete: {
    type: LayoutAnimation.Types.spring,
    springDamping: 0.8,
    property: LayoutAnimation.Properties.opacity,
  },
};

interface TapToPayOnboardingProps {
  visible: boolean;
  onClose: () => void;
  onComplete: () => void;
  /**
   * Whether the current instructor is the account owner/admin who can accept T&C.
   * Apple TTPOi requirement 3.8.1/5.10: Non-admin users must see a message
   * directing them to contact their admin to set up Tap to Pay.
   *
   * Defaults to true until the backend provides admin detection.
   * Set to false for non-admin instructors once the backend field is available.
   */
  isAccountOwner?: boolean;
}

export function TapToPayOnboarding({
  visible,
  onClose,
  onComplete,
  isAccountOwner = true,
}: TapToPayOnboardingProps) {
  const { t } = useTranslation();
  const styles = useOnboardingStyles();
  const { colors } = useStyles();

  const [currentStep, setCurrentStep] = useState<OnboardingStep>("welcome");

  // Fade animation for step content
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const currentStepIndex = STEPS.indexOf(currentStep);
  const isLastStep = currentStepIndex === TOTAL_STEPS - 1;
  const isFirstStep = currentStepIndex === 0;

  // Animate step transition
  const animateStepChange = useCallback(
    (nextStep: OnboardingStep) => {
      Haptics.selectionAsync();

      // Fade out
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => {
        LayoutAnimation.configureNext(SPRING_CONFIG);
        setCurrentStep(nextStep);

        // Fade in
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();
      });
    },
    [fadeAnim]
  );

  const handleNext = useCallback(() => {
    if (isLastStep) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Reset state for potential future re-use
      setCurrentStep("welcome");
      onComplete();
    } else {
      const nextStep = STEPS[currentStepIndex + 1] as OnboardingStep;
      animateStepChange(nextStep);
    }
  }, [isLastStep, currentStepIndex, animateStepChange, onComplete]);

  const handleBack = useCallback(() => {
    if (!isFirstStep) {
      const prevStep = STEPS[currentStepIndex - 1] as OnboardingStep;
      animateStepChange(prevStep);
    }
  }, [isFirstStep, currentStepIndex, animateStepChange]);

  const handleClose = useCallback(() => {
    // Reset state on close
    setCurrentStep("welcome");
    onClose();
  }, [onClose]);

  const handleViewTerms = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await WebBrowser.openBrowserAsync(STRIPE_TERMINAL_TERMS_URL);
  }, []);

  const prefix = "lessonDetail.payment.tapToPayOnboarding";

  // Apple TTPOi requirement 3.8.1/5.10 — non-admin users see a guard message
  if (!isAccountOwner) {
    const guardFooter = (
      <View style={styles.footer}>
        <View />
        <Pressable
          style={({ pressed }) => [styles.nextButton, pressed && styles.buttonPressed]}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel={t(`${prefix}.nonAdminGuard.dismiss`)}
        >
          <Text style={styles.nextButtonText}>{t(`${prefix}.nonAdminGuard.dismiss`)}</Text>
        </Pressable>
      </View>
    );

    return (
      <BottomSheet
        visible={visible}
        onClose={handleClose}
        showCloseButton
        showHandle
        footer={guardFooter}
        testID="tap-to-pay-non-admin-guard"
      >
        <View style={styles.iconContainer}>
          <View style={[styles.iconCircle, styles.iconCircleWarning]}>
            <UserX size={40} color="#D97706" />
          </View>
        </View>
        <Text style={styles.stepTitle}>{t(`${prefix}.nonAdminGuard.title`)}</Text>
        <Text style={styles.stepSubtitle}>{t(`${prefix}.nonAdminGuard.description`)}</Text>
        <View style={styles.infoCard}>
          <Text style={styles.infoCardText}>{t(`${prefix}.nonAdminGuard.contactAdmin`)}</Text>
        </View>
      </BottomSheet>
    );
  }

  // Footer with navigation buttons
  const footer = (
    <View style={styles.footer}>
      {!isFirstStep ? (
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.buttonPressed]}
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel={t(`${prefix}.navigation.back`)}
        >
          <Text style={styles.backButtonText}>{t(`${prefix}.navigation.back`)}</Text>
        </Pressable>
      ) : (
        <View />
      )}
      <Pressable
        style={({ pressed }) => [styles.nextButton, pressed && styles.buttonPressed]}
        onPress={handleNext}
        accessibilityRole="button"
        accessibilityLabel={
          isLastStep ? t(`${prefix}.navigation.done`) : t(`${prefix}.navigation.next`)
        }
      >
        <Text style={styles.nextButtonText}>
          {isLastStep ? t(`${prefix}.navigation.done`) : t(`${prefix}.navigation.next`)}
        </Text>
        {!isLastStep && <ChevronRight size={18} color="#FFFFFF" />}
      </Pressable>
    </View>
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={handleClose}
      showCloseButton
      showHandle
      footer={footer}
      testID="tap-to-pay-onboarding"
    >
      {/* Step indicator dots */}
      <View
        style={styles.stepIndicator}
        accessibilityLabel={t(`${prefix}.navigation.stepOf`, {
          current: currentStepIndex + 1,
          total: TOTAL_STEPS,
        })}
      >
        {STEPS.map((step, index) => (
          <View
            key={step}
            style={[
              styles.dot,
              index === currentStepIndex && styles.dotActive,
              index < currentStepIndex && styles.dotCompleted,
            ]}
          />
        ))}
      </View>

      {/* Step content — order: Welcome → Terms → How It Works → PIN Education
           Apple TTPOi req 4.1: education screens shown AFTER T&C acceptance */}
      <Animated.View style={{ opacity: fadeAnim }}>
        {currentStep === "welcome" && (
          <WelcomeStep t={t} prefix={prefix} colors={colors} styles={styles} />
        )}
        {currentStep === "terms" && (
          <TermsStep
            t={t}
            prefix={prefix}
            colors={colors}
            styles={styles}
            onViewTerms={handleViewTerms}
          />
        )}
        {currentStep === "howItWorks" && <HowItWorksStep t={t} prefix={prefix} styles={styles} />}
        {currentStep === "pinEducation" && (
          <PinEducationStep t={t} prefix={prefix} colors={colors} styles={styles} />
        )}
      </Animated.View>
    </BottomSheet>
  );
}

// --- Step Components ---

interface StepProps {
  t: (key: string, options?: Record<string, string | number>) => string;
  prefix: string;
  colors: ReturnType<typeof useStyles>["colors"];
  styles: ReturnType<typeof useOnboardingStyles>;
}

function WelcomeStep({ t, prefix, colors, styles }: StepProps) {
  const features = [
    { icon: Smartphone, key: "noHardware" },
    { icon: Shield, key: "fast" },
    { icon: CheckCircle, key: "instant" },
    { icon: CreditCard, key: "cards" },
    { icon: Wifi, key: "wallets" },
  ] as const;

  return (
    <View>
      {/* Icon */}
      <View style={styles.iconContainer}>
        <View style={styles.iconCircle}>
          <Wifi size={40} color={colors.primary} />
        </View>
      </View>

      <Text style={styles.stepTitle}>{t(`${prefix}.welcome.title`)}</Text>
      <Text style={styles.stepSubtitle}>{t(`${prefix}.welcome.subtitle`)}</Text>

      <View style={styles.featureList}>
        {features.map(({ icon: Icon, key }) => (
          <View key={key} style={styles.featureItem}>
            <View style={styles.featureIconWrapper}>
              <Icon size={20} color={colors.primary} />
            </View>
            <Text style={styles.featureText}>{t(`${prefix}.welcome.features.${key}`)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function HowItWorksStep({ t, prefix, styles }: Pick<StepProps, "t" | "prefix" | "styles">) {
  const steps = [
    { number: "1", key: "step1" },
    { number: "2", key: "step2" },
    { number: "3", key: "step3" },
    { number: "!", key: "fallback" },
  ] as const;

  return (
    <View>
      <View style={styles.iconContainer}>
        <View style={styles.iconCircle}>
          <CreditCard size={40} color={primary.DEFAULT} />
        </View>
      </View>

      <Text style={styles.stepTitle}>{t(`${prefix}.howItWorks.title`)}</Text>
      <Text style={styles.stepSubtitle}>{t(`${prefix}.howItWorks.subtitle`)}</Text>

      <View style={styles.stepsList}>
        {steps.map(({ number, key }, index) => (
          <View key={key} style={styles.numberedStep}>
            <View style={styles.stepNumberContainer}>
              <Text style={styles.stepNumber}>{number}</Text>
              {index < steps.length - 1 && <View style={styles.stepConnector} />}
            </View>
            <Text style={styles.stepText}>{t(`${prefix}.howItWorks.${key}`)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function PinEducationStep({ t, prefix, colors, styles }: StepProps) {
  return (
    <View>
      <View style={styles.iconContainer}>
        <View style={[styles.iconCircle, styles.iconCircleWarning]}>
          <Hash size={40} color="#D97706" />
        </View>
      </View>

      <Text style={styles.stepTitle}>{t(`${prefix}.pinEducation.title`)}</Text>
      <Text style={styles.stepSubtitle}>{t(`${prefix}.pinEducation.subtitle`)}</Text>

      <View style={styles.infoCard}>
        <Text style={styles.infoCardText}>{t(`${prefix}.pinEducation.description`)}</Text>
      </View>

      <View style={styles.infoCardSecondary}>
        <CheckCircle size={16} color={colors.primary} />
        <Text style={styles.infoCardSecondaryText}>{t(`${prefix}.pinEducation.normal`)}</Text>
      </View>

      <View style={styles.infoCardSecondary}>
        <AlertCircle size={16} color={colors.textSecondary} />
        <Text style={styles.infoCardSecondaryText}>
          {t(`${prefix}.pinEducation.accessibility`)}
        </Text>
      </View>

      <View style={styles.infoCardSecondary}>
        <AlertCircle size={16} color={colors.textSecondary} />
        <Text style={styles.infoCardSecondaryText}>{t(`${prefix}.pinEducation.oneReader`)}</Text>
      </View>
    </View>
  );
}

interface TermsStepProps extends StepProps {
  onViewTerms: () => void;
}

function TermsStep({ t, prefix, colors, styles, onViewTerms }: TermsStepProps) {
  return (
    <View>
      <View style={styles.iconContainer}>
        <View style={styles.iconCircle}>
          <Shield size={40} color={colors.primary} />
        </View>
      </View>

      <Text style={styles.stepTitle}>{t(`${prefix}.terms.title`)}</Text>
      <Text style={styles.stepSubtitle}>{t(`${prefix}.terms.subtitle`)}</Text>

      <View style={styles.infoCard}>
        <Text style={styles.infoCardText}>{t(`${prefix}.terms.description`)}</Text>
      </View>

      {/* System T&C note */}
      <View style={styles.infoCardSecondary}>
        <CheckCircle size={16} color={colors.primary} />
        <Text style={styles.infoCardSecondaryText}>{t(`${prefix}.terms.systemNote`)}</Text>
      </View>

      {/* View Terms Link */}
      <Pressable
        style={({ pressed }) => [styles.termsLink, pressed && styles.buttonPressed]}
        onPress={onViewTerms}
        accessibilityRole="link"
        accessibilityLabel={t(`${prefix}.terms.viewTerms`)}
      >
        <ExternalLink size={16} color={colors.primary} />
        <Text style={styles.termsLinkText}>{t(`${prefix}.terms.viewTerms`)}</Text>
      </Pressable>
    </View>
  );
}

// --- Styles ---

const useOnboardingStyles = createThemedStyles((colors) => ({
  // Step indicator
  stepIndicator: {
    flexDirection: "row" as const,
    justifyContent: "center" as const,
    gap: 8,
    marginBottom: spacing[5],
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    backgroundColor: primary.DEFAULT,
    width: 24,
    borderRadius: 4,
  },
  dotCompleted: {
    backgroundColor: primary.light,
  },

  // Icon
  iconContainer: {
    alignItems: "center" as const,
    marginBottom: spacing[4],
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: `${primary.DEFAULT}15`,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  iconCircleWarning: {
    backgroundColor: "#FEF3C7",
  },

  // Step text
  stepTitle: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: colors.text,
    textAlign: "center" as const,
    marginBottom: spacing[2],
  },
  stepSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center" as const,
    lineHeight: 22,
    marginBottom: spacing[5],
  },

  // Features list (Welcome step)
  featureList: {
    gap: spacing[3],
  },
  featureItem: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[3],
  },
  featureIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    backgroundColor: `${primary.DEFAULT}15`,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  featureText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
    lineHeight: 22,
  },

  // Numbered steps (How It Works step)
  stepsList: {
    gap: spacing[1],
  },
  numberedStep: {
    flexDirection: "row" as const,
    gap: spacing[3],
    minHeight: 56,
  },
  stepNumberContainer: {
    alignItems: "center" as const,
    width: 32,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: primary.DEFAULT,
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700" as const,
    textAlign: "center" as const,
    lineHeight: 32,
    overflow: "hidden" as const,
  },
  stepConnector: {
    width: 2,
    flex: 1,
    backgroundColor: primary.light,
    marginVertical: 4,
  },
  stepText: {
    fontSize: 15,
    color: colors.text,
    flex: 1,
    lineHeight: 22,
    paddingTop: 5,
  },

  // Info cards (PIN education & Terms)
  infoCard: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoCardText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 24,
  },
  infoCardSecondary: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: spacing[2],
    marginBottom: spacing[3],
    paddingHorizontal: spacing[1],
  },
  infoCardSecondaryText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 20,
  },

  // Terms link
  termsLink: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[2],
    marginBottom: spacing[4],
    paddingVertical: spacing[2],
  },
  termsLinkText: {
    fontSize: 15,
    color: primary.DEFAULT,
    fontWeight: "500" as const,
  },

  // Checkbox
  checkboxRow: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: spacing[3],
    paddingVertical: spacing[2],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: primary.DEFAULT,
    borderColor: primary.DEFAULT,
  },
  checkboxLabel: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
    lineHeight: 22,
  },

  // Footer navigation
  footer: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
  },
  backButton: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.lg,
  },
  backButtonText: {
    fontSize: 16,
    color: colors.textSecondary,
    fontWeight: "500" as const,
  },
  nextButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: primary.DEFAULT,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[5],
    borderRadius: borderRadius.lg,
    gap: spacing[1],
  },
  nextButtonDisabled: {
    backgroundColor: colors.border,
  },
  nextButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "600" as const,
  },
  nextButtonTextDisabled: {
    color: colors.textSecondary,
  },
  buttonPressed: {
    opacity: 0.7,
  },
}));

export default TapToPayOnboarding;
