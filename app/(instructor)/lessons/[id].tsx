/**
 * Lesson Detail Screen
 * Detailed view of a scheduled lesson with student info, route, and actions
 * Features: Smooth animations, haptic feedback, modern bottom sheets with swipe actions
 * Lesson completion flow with mileage, remarks, and signature capture
 */

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  Modal,
  Dimensions,
  PanResponder,
  TextInput,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  InputAccessoryView,
  Linking,
  Alert,
  Share,
} from "react-native";
import {
  useRef,
  useEffect,
  useCallback,
  useState,
  useMemo,
  forwardRef,
  useImperativeHandle,
} from "react";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Calendar,
  Clock,
  MapPin,
  Car,
  FileText,
  CalendarClock,
  XCircle,
  Map,
  CheckCircle,
  MoreHorizontal,
  AlertTriangle,
  ChevronRight,
  MessageCircle,
  Gauge,
  Pen,
  RotateCcw,
  X,
  Phone,
  Mail,
  Euro,
  CreditCard,
  User,
} from "lucide-react-native";
import Svg, { Path, G } from "react-native-svg";
import { captureRef } from "react-native-view-shot";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, differenceInMinutes } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import {
  Avatar,
  BlurredHeaderScreen,
  BottomSheet,
  SwipeToAction,
  Skeleton,
  SkeletonText,
  SkeletonBox,
} from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { sanitizeMileage, sanitizeTextInput } from "@/utils/validation";
import { instructorApi, completeAppointment } from "@/api/instructor.api";
import { getErrorMessage } from "@/api/client";
import { useAuth } from "@/hooks/useAuth";
import { instructorQueryKeys } from "@/hooks/useInstructorProfile";
import { useMobileRestrictions } from "@/hooks/useMobileRestrictions";
import { useAtom } from "jotai";
import { useStripeTerminal } from "@/hooks/useStripeTerminal";
import {
  TapToPayButton,
  PaymentSuccessSheet,
  TapToPayOnboarding,
  RefundSection,
} from "@/components/payment";
import { tapToPayOnboardingCompletedAtom } from "@/store/tap-to-pay.atom";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Unique ID for hiding the keyboard accessory view on iOS
const INPUT_ACCESSORY_VIEW_ID = "lesson-completion-input";

// Signature canvas dimensions (matching admin panel: 600x170)
const SIGNATURE_WIDTH = SCREEN_WIDTH - 48;
const SIGNATURE_HEIGHT = 170;

// Lesson type colors
const LESSON_TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  highway: { bg: "#16A085", text: "#FFFFFF" },
  parking: { bg: "#3498DB", text: "#FFFFFF" },
  first: { bg: "#16A085", text: "#FFFFFF" },
  normal: { bg: "#003D82", text: "#FFFFFF" },
  night: { bg: "#2C3E50", text: "#FFFFFF" },
  city: { bg: "#003D82", text: "#FFFFFF" },
  exam: { bg: "#C0392B", text: "#FFFFFF" },
  basic: { bg: "#8E44AD", text: "#FFFFFF" },
};

// Time slots for reschedule
const TIME_SLOTS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
  "18:00",
];

// Signature Canvas Component with proper touch handling
export interface SignatureCanvasRef {
  captureAsPng: () => Promise<string | null>;
  hasSignature: () => boolean;
}

const SignatureCanvas = forwardRef<
  SignatureCanvasRef,
  {
    onSave: (paths: string) => void;
    onClear: () => void;
    onSigningStart?: () => void;
    onSigningEnd?: () => void;
    placeholderText: string;
    labelText: string;
  }
>(function SignatureCanvas(
  { onSave, onClear, onSigningStart, onSigningEnd, placeholderText, labelText },
  ref
) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const [paths, setPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<string>("");
  const currentPathRef = useRef<string>("");
  const pathsRef = useRef<string[]>([]);
  const canvasViewRef = useRef<View>(null);

  // Expose capture method via ref
  useImperativeHandle(ref, () => ({
    captureAsPng: async () => {
      if (!canvasViewRef.current || pathsRef.current.length === 0) {
        return null;
      }
      try {
        const uri = await captureRef(canvasViewRef, {
          format: "png",
          quality: 1,
          result: "data-uri",
        });
        return uri;
      } catch {
        return null;
      }
    },
    hasSignature: () => pathsRef.current.length > 0,
  }));

  // Keep refs in sync with callbacks
  const onSigningStartRef = useRef(onSigningStart);
  const onSigningEndRef = useRef(onSigningEnd);
  const onSaveRef = useRef(onSave);

  useEffect(() => {
    onSigningStartRef.current = onSigningStart;
    onSigningEndRef.current = onSigningEnd;
    onSaveRef.current = onSave;
  }, [onSigningStart, onSigningEnd, onSave]);

  // Create panResponder once and use refs for callbacks
  const panResponder = useRef(
    PanResponder.create({
      // Capture touch events immediately
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      // Prevent parent from stealing touch
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (evt) => {
        onSigningStartRef.current?.();
        const { locationX, locationY } = evt.nativeEvent;
        const newPath = `M ${locationX.toFixed(1)} ${locationY.toFixed(1)}`;
        currentPathRef.current = newPath;
        setCurrentPath(newPath);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        // Clamp to canvas bounds
        const x = Math.max(0, Math.min(locationX, SIGNATURE_WIDTH));
        const y = Math.max(0, Math.min(locationY, SIGNATURE_HEIGHT));
        const newPath = `${currentPathRef.current} L ${x.toFixed(1)} ${y.toFixed(1)}`;
        currentPathRef.current = newPath;
        setCurrentPath(newPath);
      },
      onPanResponderRelease: () => {
        onSigningEndRef.current?.();
        if (currentPathRef.current && currentPathRef.current.includes("L")) {
          const completedPath = currentPathRef.current;
          pathsRef.current = [...pathsRef.current, completedPath];
          setPaths([...pathsRef.current]);
          // Notify parent of saved signature
          onSaveRef.current(pathsRef.current.join(" "));
        }
        currentPathRef.current = "";
        setCurrentPath("");
      },
      onPanResponderTerminate: () => {
        onSigningEndRef.current?.();
        if (currentPathRef.current && currentPathRef.current.includes("L")) {
          const completedPath = currentPathRef.current;
          pathsRef.current = [...pathsRef.current, completedPath];
          setPaths([...pathsRef.current]);
          onSaveRef.current(pathsRef.current.join(" "));
        }
        currentPathRef.current = "";
        setCurrentPath("");
      },
    })
  ).current;

  const handleClear = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    pathsRef.current = [];
    setPaths([]);
    setCurrentPath("");
    currentPathRef.current = "";
    onClear();
  }, [onClear]);

  return (
    <View style={styles.signatureContainer}>
      <View style={styles.signatureCanvasWrapper}>
        <View
          ref={canvasViewRef}
          collapsable={false}
          {...panResponder.panHandlers}
          style={[styles.signatureCanvas, { width: SIGNATURE_WIDTH, height: SIGNATURE_HEIGHT }]}
        >
          <Svg width={SIGNATURE_WIDTH} height={SIGNATURE_HEIGHT}>
            <G>
              {paths.map((path, index) => (
                <Path
                  key={`path-${index}`}
                  d={path}
                  stroke="#000"
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
              {currentPath && (
                <Path
                  d={currentPath}
                  stroke="#000"
                  strokeWidth={2.5}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </G>
          </Svg>

          {/* Placeholder text when empty */}
          {paths.length === 0 && !currentPath && (
            <View style={styles.signaturePlaceholder}>
              <Pen size={24} color={colors.textSecondary} />
              <Text style={styles.signaturePlaceholderText}>{placeholderText}</Text>
            </View>
          )}
        </View>

        {/* Clear button */}
        {paths.length > 0 && (
          <Pressable
            style={styles.signatureClearButton}
            onPress={handleClear}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <RotateCcw size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      <Text style={styles.signatureLabel}>{labelText}</Text>
    </View>
  );
});

// Lesson Completion Sheet with mileage, remarks, signature, and optional payment
function LessonCompletionSheet({
  visible,
  onClose,
  onComplete,
  studentName,
  studentId,
  appointmentId,
  lessonPrice,
  isPaid,
}: {
  visible: boolean;
  onClose: () => void;
  onComplete: (data: {
    mileage: string;
    remarks: string;
    signature: string;
    paymentIntentId?: string;
  }) => Promise<void>;
  studentName: string;
  studentId?: string;
  appointmentId?: string;
  lessonPrice?: number;
  isPaid?: boolean;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [mileage, setMileage] = useState("");
  const [remarks, setRemarks] = useState("");
  const [hasSignature, setHasSignature] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<"info" | "signature" | "payment">("info");
  const [isSigning, setIsSigning] = useState(false);
  const [signaturePng, setSignaturePng] = useState<string | null>(null);
  const [paymentIntentId, setPaymentIntentId] = useState<string | undefined>(undefined);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [translatedPaymentError, setTranslatedPaymentError] = useState<string | null>(null);
  const [isCompletingLesson, setIsCompletingLesson] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingCompleted, setOnboardingCompleted] = useAtom(tapToPayOnboardingCompletedAtom);

  // Check if payment step should be shown
  const showPaymentOption = !isPaid && lessonPrice && lessonPrice > 0 && studentId;

  // Stripe Terminal for Tap to Pay
  const {
    collectPayment,
    paymentStatus,
    paymentError,
    connectionStatus: terminalConnectionStatus,
    isConnected: isTerminalConnected,
    resetPaymentStatus,
  } = useStripeTerminal({
    autoFetchConfig: !!showPaymentOption,
    autoInitialize: !!showPaymentOption,
  });

  const scrollViewRef = useRef<ScrollView>(null);
  const signatureCanvasRef = useRef<SignatureCanvasRef>(null);

  // Animation values
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const [isVisible, setIsVisible] = useState(false);

  // Ref to track completing state for pan responder (useMemo doesn't update with state)
  const isCompletingLessonRef = useRef(isCompletingLesson);
  useEffect(() => {
    isCompletingLessonRef.current = isCompletingLesson;
  }, [isCompletingLesson]);

  // Pan responder for drag to close
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isCompletingLessonRef.current,
        onMoveShouldSetPanResponder: (_, gestureState) =>
          !isCompletingLessonRef.current && gestureState.dy > 10,
        onPanResponderMove: (_, gestureState) => {
          if (!isCompletingLessonRef.current && gestureState.dy > 0) {
            slideAnim.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
          if (isCompletingLessonRef.current) {
            // Reset position if completion is in progress
            Animated.spring(slideAnim, {
              toValue: 0,
              friction: 8,
              tension: 65,
              useNativeDriver: true,
            }).start();
            return;
          }
          if (gestureState.dy > 150 || gestureState.vy > 0.5) {
            handleAnimatedClose();
          } else {
            Animated.spring(slideAnim, {
              toValue: 0,
              friction: 8,
              tension: 65,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slideAnim]
  );

  const handleAnimatedClose = useCallback(() => {
    // Prevent closing while backend completion is in progress
    if (isCompletingLesson) {
      return;
    }

    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsVisible(false);
      setStep("info");
      setMileage("");
      setRemarks("");
      setHasSignature(false);
      setIsLoading(false);
      setSignaturePng(null);
      setPaymentIntentId(undefined);
      setShowPaymentSuccess(false);
      setIsCompletingLesson(false);
      resetPaymentStatus(); // Reset Tap to Pay status for next payment attempt
      onClose();
    });
  }, [slideAnim, backdropAnim, onClose, resetPaymentStatus, isCompletingLesson]);

  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      slideAnim.setValue(SCREEN_HEIGHT);
      backdropAnim.setValue(0);

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 12,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!visible && isVisible) {
      // Handle external closing (e.g., after successful completion)
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsVisible(false);
        setStep("info");
        setMileage("");
        setRemarks("");
        setHasSignature(false);
        setIsLoading(false);
        setSignaturePng(null);
        setPaymentIntentId(undefined);
        setShowPaymentSuccess(false);
      });
    }
  }, [visible, isVisible, slideAnim, backdropAnim]);

  // NOTE: Auto-initialize disabled - was causing UI hangs due to SDK blocking main thread
  // The terminal will initialize when user presses the Tap to Pay button instead
  // This provides a better UX as the user sees immediate feedback when they tap the button

  const handleContinueToSignature = useCallback(() => {
    if (!mileage.trim()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setStep("signature");
  }, [mileage]);

  const handleSwipeComplete = useCallback(async () => {
    // Capture signature as PNG using view-shot
    const captured = await signatureCanvasRef.current?.captureAsPng();

    if (!captured) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      throw new Error("Signature required");
    }

    // Save signature for later use
    setSignaturePng(captured);

    // If payment option is available, go to payment step
    if (showPaymentOption) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setStep("payment");
      return;
    }

    // Otherwise, complete directly
    await onComplete({ mileage, remarks: sanitizeTextInput(remarks), signature: captured });
  }, [mileage, remarks, onComplete, showPaymentOption]);

  // Handle final completion (after optional payment)
  const handleFinalComplete = useCallback(async () => {
    if (!signaturePng) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Show error to user instead of silently failing
      Alert.alert(t("common.error"), t("lessonDetail.completion.signatureRequired"), [
        { text: t("common.ok") },
      ]);
      return;
    }

    setIsLoading(true);
    try {
      await onComplete({
        mileage,
        remarks: sanitizeTextInput(remarks),
        signature: signaturePng,
        paymentIntentId,
      });
      // Reset loading state on success - the close animation callback also does this,
      // but adding it here ensures consistent state even if animation is interrupted
      setIsLoading(false);
    } catch {
      // Error feedback is already shown by onComplete (handleComplete)
      // Just reset loading state - don't re-throw to avoid unhandled rejections
      setIsLoading(false);
    }
  }, [mileage, remarks, signaturePng, paymentIntentId, onComplete, t]);

  // Handle skip payment - complete without payment
  const handleSkipPayment = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await handleFinalComplete();
  }, [handleFinalComplete]);

  // Handle payment success - store payment intent ID and show success
  const handlePaymentSuccess = useCallback((intentId: string) => {
    setPaymentIntentId(intentId);
    setShowPaymentSuccess(true);
  }, []);

  // Handle payment success done - close all modals
  // The lesson is already completed on backend before showing success sheet
  // Data is already refetched in handleComplete, so we just close everything
  const handlePaymentSuccessDone = useCallback(() => {
    // Close both sheets simultaneously
    setShowPaymentSuccess(false);
    onClose(); // Close the completion sheet
  }, [onClose]);

  // Share payment receipt via native share sheet
  const handleShareReceipt = useCallback(async () => {
    const formattedAmount = new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(lessonPrice || 0);

    const timestamp = new Date().toLocaleString("de-DE", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const shortRef = paymentIntentId
      ? paymentIntentId.replace("pi_", "").slice(0, 8).toUpperCase()
      : "";

    const message = t("lessonDetail.payment.shareReceipt.message", {
      amount: formattedAmount,
      student: studentName || "",
      date: timestamp,
      reference: shortRef,
    });

    try {
      await Share.share({ message });
    } catch {
      // User cancelled share — no action needed
    }
  }, [lessonPrice, paymentIntentId, studentName, t]);

  // Handle Tap to Pay onboarding completion
  const handleOnboardingComplete = useCallback(() => {
    setOnboardingCompleted(true);
    setShowOnboarding(false);
  }, [setOnboardingCompleted]);

  // Handle collect payment via Tap to Pay
  // Flow: Payment → Complete lesson on backend → Show success sheet
  const handleCollectPayment = useCallback(async () => {
    if (!studentId || !lessonPrice) return;

    // Gate: show onboarding wizard on first use
    if (!onboardingCompleted) {
      setShowOnboarding(true);
      return;
    }

    // Validate signature is captured before starting payment
    if (!signaturePng) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t("common.error"), t("lessonDetail.completion.signatureRequired"), [
        { text: t("common.ok") },
      ]);
      return;
    }

    // Clear any previous error
    setTranslatedPaymentError(null);

    try {
      // Step 1: Process payment via Tap to Pay
      const result = await collectPayment({
        amount: lessonPrice,
        studentId,
        appointmentId,
        description: `Fahrstunde mit ${studentName}`,
      });

      if (result.success && result.paymentIntentId) {
        // Step 2: Complete the lesson on backend (with signature, mileage, and payment info)
        // This happens BEFORE showing the success sheet so everything is done when user sees "success"

        // Show "completing" state in the button - prevents user from closing
        setIsCompletingLesson(true);

        try {
          await onComplete({
            mileage,
            remarks: sanitizeTextInput(remarks),
            signature: signaturePng,
            paymentIntentId: result.paymentIntentId,
          });

          setIsCompletingLesson(false);

          // Step 3: Show success sheet - at this point everything is done
          handlePaymentSuccess(result.paymentIntentId);
        } catch (completeError) {
          // If lesson completion fails, show error but payment was successful
          setIsCompletingLesson(false);
          const errorMessage = getErrorMessage(completeError);
          setTranslatedPaymentError(errorMessage || t("lessonDetail.completion.errorMessage"));
        }
      } else if (!result.success && result.errorCode) {
        // Translate error using error code for i18n support
        const translatedError = t(`lessonDetail.payment.terminalErrors.${result.errorCode}`);
        setTranslatedPaymentError(translatedError);
      } else if (!result.success && result.error) {
        // Fallback to raw error message if no error code
        setTranslatedPaymentError(result.error);
      }
    } catch (error) {
      // Handle any unexpected errors gracefully
      const errorMessage =
        error instanceof Error
          ? error.message
          : t("lessonDetail.payment.terminalErrors.unexpectedError");
      setTranslatedPaymentError(errorMessage);
    }
  }, [
    studentId,
    lessonPrice,
    appointmentId,
    studentName,
    signaturePng,
    mileage,
    remarks,
    collectPayment,
    onComplete,
    handlePaymentSuccess,
    onboardingCompleted,
    t,
  ]);

  // Handle signing start/end to control scroll
  const handleSigningStart = useCallback(() => {
    setIsSigning(true);
  }, []);

  const handleSigningEnd = useCallback(() => {
    setIsSigning(false);
  }, []);

  if (!isVisible && !visible) return null;

  return (
    <Modal visible={isVisible} transparent animationType="none" statusBarTranslucent>
      <KeyboardAvoidingView
        style={styles.completionModalContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        {/* Backdrop - pointerEvents="none" so touches pass through to sheet */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.completionBackdrop,
            { opacity: backdropAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) },
          ]}
        />
        {/* Invisible pressable layer behind sheet for dismissing */}
        <Pressable
          style={styles.completionBackdropPressable}
          onPress={handleAnimatedClose}
          disabled={isCompletingLesson}
        />

        <Animated.View
          style={[
            styles.completionSheet,
            { paddingBottom: insets.bottom + 16 },
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Handle for drag */}
          <View {...panResponder.panHandlers} style={styles.completionHandleContainer}>
            <View style={styles.completionHandle} />
          </View>

          {/* Close button - hidden during completion to prevent confusion */}
          <Pressable
            style={[styles.completionCloseButton, isCompletingLesson && { opacity: 0.3 }]}
            onPress={handleAnimatedClose}
            disabled={isCompletingLesson}
          >
            <X size={24} color={colors.textSecondary} />
          </Pressable>

          {step === "info" && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.completionScrollContent}
            >
              {/* Icon */}
              <View style={[styles.completionIcon, { backgroundColor: colors.success + "15" }]}>
                <CheckCircle size={40} color={colors.success} />
              </View>

              {/* Title */}
              <Text style={styles.completionTitle}>{t("lessonDetail.completion.title")}</Text>
              <Text style={styles.completionSubtitle}>
                {t("lessonDetail.completion.lessonWith", { name: studentName })}
              </Text>

              {/* Mileage Input */}
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>{t("lessonDetail.completion.mileageLabel")}</Text>
                <View style={styles.inputWrapper}>
                  <Gauge size={20} color={colors.textSecondary} />
                  <TextInput
                    style={styles.textInput}
                    placeholder={t("lessonDetail.completion.mileagePlaceholder")}
                    placeholderTextColor={colors.textSecondary}
                    value={mileage}
                    onChangeText={(text) => setMileage(sanitizeMileage(text))}
                    keyboardType="number-pad"
                    maxLength={7}
                    inputAccessoryViewID={
                      Platform.OS === "ios" ? INPUT_ACCESSORY_VIEW_ID : undefined
                    }
                  />
                  <Text style={styles.inputSuffix}>{t("lessonDetail.completion.mileageUnit")}</Text>
                </View>
              </View>

              {/* Remarks Input */}
              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>{t("lessonDetail.completion.remarksLabel")}</Text>
                <View style={[styles.inputWrapper, styles.textAreaWrapper]}>
                  <TextInput
                    style={styles.textArea}
                    placeholder={t("lessonDetail.completion.remarksPlaceholder")}
                    placeholderTextColor={colors.textSecondary}
                    value={remarks}
                    onChangeText={setRemarks}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    autoCorrect={true}
                    autoCapitalize="sentences"
                    maxLength={500}
                    inputAccessoryViewID={
                      Platform.OS === "ios" ? INPUT_ACCESSORY_VIEW_ID : undefined
                    }
                  />
                </View>
              </View>

              {/* Continue Button */}
              <Pressable
                style={[styles.continueButton, !mileage.trim() && styles.continueButtonDisabled]}
                onPress={handleContinueToSignature}
                disabled={!mileage.trim()}
              >
                <Text style={styles.continueButtonText}>
                  {t("lessonDetail.completion.continueToSignature")}
                </Text>
                <ChevronRight size={20} color="#FFFFFF" />
              </Pressable>
            </ScrollView>
          )}

          {step === "signature" && (
            <ScrollView
              ref={scrollViewRef}
              showsVerticalScrollIndicator={false}
              scrollEnabled={!isSigning}
              contentContainerStyle={styles.completionScrollContent}
            >
              {/* Back button */}
              <Pressable
                style={styles.backToInfoButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setStep("info");
                }}
              >
                <Text style={styles.backToInfoText}>← {t("lessonDetail.completion.back")}</Text>
              </Pressable>

              {/* Icon */}
              <View style={[styles.completionIcon, { backgroundColor: colors.primary + "15" }]}>
                <Pen size={36} color={colors.primary} />
              </View>

              {/* Title */}
              <Text style={styles.completionTitle}>
                {t("lessonDetail.signature.studentSignature")}
              </Text>
              <Text style={styles.completionSubtitle}>
                {t("lessonDetail.signature.pleaseSign")}
              </Text>

              {/* Signature Canvas */}
              <SignatureCanvas
                ref={signatureCanvasRef}
                onSave={() => setHasSignature(true)}
                onClear={() => setHasSignature(false)}
                onSigningStart={handleSigningStart}
                onSigningEnd={handleSigningEnd}
                placeholderText={t("lessonDetail.signature.signHere")}
                labelText={t("lessonDetail.signature.studentSignature")}
              />

              {/* Summary */}
              <View style={styles.summaryBox}>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    {t("lessonDetail.completion.mileageField")}:
                  </Text>
                  <Text style={styles.summaryValue}>
                    {mileage} {t("lessonDetail.completion.mileageUnit")}
                  </Text>
                </View>
                {remarks && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>
                      {t("lessonDetail.completion.remarksField")}:
                    </Text>
                    <Text style={styles.summaryValue} numberOfLines={2}>
                      {remarks}
                    </Text>
                  </View>
                )}
              </View>

              {/* Swipe to Complete (or Continue to Payment) */}
              <View style={styles.swipeActionContainer}>
                <SwipeToAction
                  label={
                    showPaymentOption
                      ? t("lessonDetail.payment.swipeToPayment")
                      : t("lessonDetail.completion.swipeToComplete")
                  }
                  successLabel={
                    showPaymentOption
                      ? t("lessonDetail.payment.readyForPayment")
                      : t("lessonDetail.completion.completed")
                  }
                  onComplete={handleSwipeComplete}
                  variant="primary"
                  isLoading={isLoading}
                  disabled={!hasSignature}
                />
              </View>
            </ScrollView>
          )}

          {step === "payment" && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.completionScrollContent}
            >
              {/* Back button */}
              <Pressable
                style={styles.backToInfoButton}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setStep("signature");
                }}
              >
                <Text style={styles.backToInfoText}>← {t("lessonDetail.completion.back")}</Text>
              </Pressable>

              {/* Icon */}
              <View style={[styles.completionIcon, { backgroundColor: colors.primary + "15" }]}>
                <CreditCard size={36} color={colors.primary} />
              </View>

              {/* Title */}
              <Text style={styles.completionTitle}>{t("lessonDetail.payment.collectPayment")}</Text>
              <Text style={styles.completionSubtitle}>
                {t("lessonDetail.payment.tapToPayDescription")}
              </Text>

              {/* Payment Amount */}
              <View style={styles.paymentAmountContainer}>
                <Text style={styles.paymentAmountLabel}>{t("lessonDetail.payment.amount")}</Text>
                <Text style={styles.paymentAmountValue}>
                  {lessonPrice !== undefined && lessonPrice !== null
                    ? new Intl.NumberFormat("de-DE", {
                        style: "currency",
                        currency: "EUR",
                      }).format(lessonPrice)
                    : "—"}
                </Text>
              </View>

              {/* Tap to Pay Button */}
              <TapToPayButton
                status={isCompletingLesson ? "completing" : paymentStatus}
                amount={lessonPrice ?? null}
                isConnected={isTerminalConnected}
                connectionStatus={terminalConnectionStatus}
                onPress={handleCollectPayment}
                disabled={
                  isCompletingLesson || (paymentStatus !== "idle" && paymentStatus !== "failed")
                }
                style={{ marginVertical: 24 }}
              />

              {/* Payment Error - show translated error if available, fallback to paymentError */}
              {(translatedPaymentError || paymentError) && (
                <View style={styles.paymentErrorContainer}>
                  <AlertTriangle size={16} color={colors.error} />
                  <Text style={styles.paymentErrorText}>
                    {translatedPaymentError || paymentError}
                  </Text>
                </View>
              )}

              {/* Skip Payment Button */}
              <Pressable
                style={styles.skipPaymentButton}
                onPress={handleSkipPayment}
                disabled={isLoading}
              >
                <Text style={styles.skipPaymentText}>{t("lessonDetail.payment.skipPayment")}</Text>
              </Pressable>
            </ScrollView>
          )}
        </Animated.View>

        {/* Empty InputAccessoryView to hide the default keyboard accessory bar on iOS */}
        {Platform.OS === "ios" && (
          <InputAccessoryView nativeID={INPUT_ACCESSORY_VIEW_ID}>
            <View />
          </InputAccessoryView>
        )}
      </KeyboardAvoidingView>

      {/* Payment Success Sheet - Receipt is automatically emailed to student */}
      <PaymentSuccessSheet
        visible={showPaymentSuccess}
        onClose={() => setShowPaymentSuccess(false)}
        amountCaptured={lessonPrice || 0}
        paymentIntentId={paymentIntentId}
        studentName={studentName}
        description={`Fahrstunde mit ${studentName}`}
        onDone={handlePaymentSuccessDone}
        onShare={handleShareReceipt}
      />

      {/* Tap to Pay Onboarding Wizard - shown on first use */}
      <TapToPayOnboarding
        visible={showOnboarding}
        onClose={() => setShowOnboarding(false)}
        onComplete={handleOnboardingComplete}
      />
    </Modal>
  );
}

// More Options Bottom Sheet - Status-aware options
interface MoreOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  onReschedule: () => void;
  onCancel: () => void;
  onContact: () => void;
  onNoShow: () => void;
  lessonStatus: string;
  isFuture: boolean;
}

function MoreOptionsSheet({
  visible,
  onClose,
  onReschedule,
  onCancel,
  onContact,
  onNoShow,
  lessonStatus,
  isFuture,
}: MoreOptionsSheetProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Build options based on lesson status
  const options = useMemo(() => {
    const result: Array<{
      icon: typeof CalendarClock;
      label: string;
      description: string;
      onPress: () => void;
      color: string;
      danger?: boolean;
    }> = [];

    // PLANNED status - future lessons can be rescheduled or cancelled
    if (lessonStatus === "PLANNED") {
      // Reschedule - only for future lessons
      if (isFuture) {
        result.push({
          icon: CalendarClock,
          label: t("lessonDetail.reschedule"),
          description: t("lessonDetail.rescheduleDescription"),
          onPress: () => {
            onClose();
            setTimeout(onReschedule, 300);
          },
          color: colors.primary,
        });
      }

      // Contact student - always available
      result.push({
        icon: MessageCircle,
        label: t("lessonDetail.contact"),
        description: t("lessonDetail.contactDescription"),
        onPress: () => {
          onClose();
          setTimeout(onContact, 300);
        },
        color: colors.info,
      });

      // Cancel - only for planned lessons
      result.push({
        icon: XCircle,
        label: t("lessonDetail.cancel"),
        description: t("lessonDetail.cancelDescription"),
        onPress: () => {
          onClose();
          setTimeout(onCancel, 300);
        },
        color: colors.error,
        danger: true,
      });
    }
    // IN_PROGRESS status - can contact or mark as no-show
    else if (lessonStatus === "IN_PROGRESS") {
      result.push({
        icon: MessageCircle,
        label: t("lessonDetail.contact"),
        description: t("lessonDetail.contactDescription"),
        onPress: () => {
          onClose();
          setTimeout(onContact, 300);
        },
        color: colors.info,
      });

      result.push({
        icon: AlertTriangle,
        label: t("lessonDetail.noShow"),
        description: t("lessonDetail.noShowDescription"),
        onPress: () => {
          onClose();
          setTimeout(onNoShow, 300);
        },
        color: colors.warning,
        danger: true,
      });
    }
    // COMPLETED, CANCELLED, NO_SHOW - only contact available
    else {
      result.push({
        icon: MessageCircle,
        label: t("lessonDetail.contact"),
        description: t("lessonDetail.contactDescription"),
        onPress: () => {
          onClose();
          setTimeout(onContact, 300);
        },
        color: colors.info,
      });
    }

    return result;
  }, [lessonStatus, isFuture, colors, t, onClose, onReschedule, onCancel, onContact, onNoShow]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("lessonDetail.options")}
      showCloseButton={false}
      showHandle={true}
    >
      <View style={styles.optionsContainer}>
        {options.map((option, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [styles.optionItem, pressed && styles.optionItemPressed]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              option.onPress();
            }}
          >
            <View style={[styles.optionIconContainer, { backgroundColor: option.color + "15" }]}>
              <option.icon size={22} color={option.color} />
            </View>
            <View style={styles.optionContent}>
              <Text style={[styles.optionLabel, option.danger && { color: colors.error }]}>
                {option.label}
              </Text>
              <Text style={styles.optionDescription}>{option.description}</Text>
            </View>
            <ChevronRight size={20} color={colors.textSecondary} />
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}

// Cancel Lesson Bottom Sheet - Taller
function CancelLessonSheet({
  visible,
  onClose,
  onConfirm,
  studentName,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  studentName: string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const handleSwipeComplete = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsLoading(false);
    onConfirm();
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} showCloseButton={false} showHandle={true}>
      <View style={styles.actionSheetContentTall}>
        {/* Warning Icon */}
        <View style={styles.actionSheetIconLarge}>
          <AlertTriangle size={44} color={colors.error} />
        </View>

        {/* Title */}
        <Text style={styles.actionSheetTitleLarge}>{t("lessonDetail.cancelSheet.title")}</Text>

        {/* Description */}
        <Text style={styles.actionSheetDescriptionLarge}>
          {t("lessonDetail.cancelSheet.confirmMessage", { name: studentName })}
        </Text>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoBoxTitle}>{t("lessonDetail.cancelSheet.whatHappensNext")}</Text>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>
              {t("lessonDetail.cancelSheet.emailNotification")}
            </Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>{t("lessonDetail.cancelSheet.pushNotification")}</Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>
              {t("lessonDetail.cancelSheet.removeFromCalendar")}
            </Text>
          </View>
        </View>

        {/* Warning Box */}
        <View style={styles.warningBoxLarge}>
          <AlertTriangle size={20} color={colors.warning} />
          <Text style={styles.warningTextLarge}>{t("lessonDetail.cancelSheet.warning")}</Text>
        </View>

        {/* Swipe to Cancel */}
        <View style={styles.swipeActionContainerLarge}>
          <SwipeToAction
            label={t("lessonDetail.cancelSheet.swipeToCancel")}
            onComplete={handleSwipeComplete}
            variant="danger"
            isLoading={isLoading}
          />
        </View>

        {/* Cancel Button */}
        <Pressable style={styles.secondaryButtonLarge} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

// No-Show Bottom Sheet
function NoShowSheet({
  visible,
  onClose,
  onConfirm,
  studentName,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  studentName: string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);

  const handleSwipeComplete = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsLoading(false);
    onConfirm();
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} showCloseButton={false} showHandle={true}>
      <View style={styles.actionSheetContentTall}>
        {/* Warning Icon */}
        <View style={styles.actionSheetIconLarge}>
          <AlertTriangle size={44} color={colors.warning} />
        </View>

        {/* Title */}
        <Text style={styles.actionSheetTitleLarge}>{t("lessonDetail.noShowSheet.title")}</Text>

        {/* Description */}
        <Text style={styles.actionSheetDescriptionLarge}>
          {t("lessonDetail.noShowSheet.confirmMessage", { name: studentName })}
        </Text>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoBoxTitle}>{t("lessonDetail.noShowSheet.whatHappensNext")}</Text>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>
              {t("lessonDetail.noShowSheet.lessonMarkedMissed")}
            </Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>{t("lessonDetail.noShowSheet.studentNotified")}</Text>
          </View>
          <View style={styles.infoBoxItem}>
            <View style={styles.infoBoxDot} />
            <Text style={styles.infoBoxText}>{t("lessonDetail.noShowSheet.feeCharged")}</Text>
          </View>
        </View>

        {/* Warning Box */}
        <View style={[styles.warningBoxLarge, { backgroundColor: colors.warning + "15" }]}>
          <AlertTriangle size={20} color={colors.warning} />
          <Text style={[styles.warningTextLarge, { color: colors.warning }]}>
            {t("lessonDetail.noShowSheet.warning")}
          </Text>
        </View>

        {/* Swipe to Confirm */}
        <View style={styles.swipeActionContainerLarge}>
          <SwipeToAction
            label={t("lessonDetail.noShowSheet.swipeToConfirm")}
            onComplete={handleSwipeComplete}
            variant="danger"
            isLoading={isLoading}
          />
        </View>

        {/* Cancel Button */}
        <Pressable style={styles.secondaryButtonLarge} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

// Reschedule Lesson Bottom Sheet - Taller
function RescheduleLessonSheet({
  visible,
  onClose,
  onConfirm,
  currentDate,
  currentTime,
}: {
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: Date, time: string) => void;
  currentDate: string;
  currentTime: string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(TIME_SLOTS[6]);
  const [isLoading, setIsLoading] = useState(false);

  // Generate next 14 days for more options
  const dates = useMemo(() => {
    const result = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      result.push(date);
    }
    return result;
  }, []);

  const getDayName = (date: Date): string => {
    const days = [
      t("lessonDetail.rescheduleSheet.days.sun"),
      t("lessonDetail.rescheduleSheet.days.mon"),
      t("lessonDetail.rescheduleSheet.days.tue"),
      t("lessonDetail.rescheduleSheet.days.wed"),
      t("lessonDetail.rescheduleSheet.days.thu"),
      t("lessonDetail.rescheduleSheet.days.fri"),
      t("lessonDetail.rescheduleSheet.days.sat"),
    ];
    return days[date.getDay()] ?? "";
  };

  const getMonthName = (date: Date): string => {
    const months = [
      t("lessonDetail.rescheduleSheet.months.jan"),
      t("lessonDetail.rescheduleSheet.months.feb"),
      t("lessonDetail.rescheduleSheet.months.mar"),
      t("lessonDetail.rescheduleSheet.months.apr"),
      t("lessonDetail.rescheduleSheet.months.may"),
      t("lessonDetail.rescheduleSheet.months.jun"),
      t("lessonDetail.rescheduleSheet.months.jul"),
      t("lessonDetail.rescheduleSheet.months.aug"),
      t("lessonDetail.rescheduleSheet.months.sep"),
      t("lessonDetail.rescheduleSheet.months.oct"),
      t("lessonDetail.rescheduleSheet.months.nov"),
      t("lessonDetail.rescheduleSheet.months.dec"),
    ];
    return months[date.getMonth()] ?? "";
  };

  const handleSwipeComplete = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsLoading(false);
    onConfirm(selectedDate, selectedTime ?? "14:00");
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} showCloseButton={false} showHandle={true}>
      <View style={styles.actionSheetContentTall}>
        {/* Icon */}
        <View style={[styles.actionSheetIconLarge, { backgroundColor: colors.primary + "15" }]}>
          <CalendarClock size={44} color={colors.primary} />
        </View>

        {/* Title */}
        <Text style={styles.actionSheetTitleLarge}>{t("lessonDetail.rescheduleSheet.title")}</Text>

        {/* Current Date Info */}
        <View style={styles.currentDateBoxLarge}>
          <Calendar size={18} color={colors.textSecondary} />
          <View style={styles.currentDateContent}>
            <Text style={styles.currentDateLabelLarge}>
              {t("lessonDetail.rescheduleSheet.currentAppointment")}
            </Text>
            <Text style={styles.currentDateValueLarge}>{currentDate}</Text>
            <Text style={styles.currentTimeValue}>{currentTime}</Text>
          </View>
        </View>

        {/* Date Selection */}
        <Text style={styles.selectionLabelLarge}>
          {t("lessonDetail.rescheduleSheet.selectNewDate")}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dateScrollContainerLarge}
        >
          {dates.map((date, index) => {
            const isSelected = date.toDateString() === selectedDate.toDateString();
            const isToday = date.toDateString() === new Date().toDateString();

            return (
              <Pressable
                key={index}
                style={[styles.dateItemLarge, isSelected && styles.dateItemSelectedLarge]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedDate(date);
                }}
              >
                <Text style={[styles.dateDayNameLarge, isSelected && styles.dateTextSelectedLarge]}>
                  {isToday ? t("lessonDetail.rescheduleSheet.days.today") : getDayName(date)}
                </Text>
                <Text style={[styles.dateNumberLarge, isSelected && styles.dateTextSelectedLarge]}>
                  {date.getDate()}
                </Text>
                <Text style={[styles.dateMonthLarge, isSelected && styles.dateTextSelectedLarge]}>
                  {getMonthName(date)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Time Selection */}
        <Text style={styles.selectionLabelLarge}>
          {t("lessonDetail.rescheduleSheet.selectNewTime")}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.timeScrollContainerLarge}
        >
          {TIME_SLOTS.map((time, index) => {
            const isSelected = time === selectedTime;

            return (
              <Pressable
                key={index}
                style={[styles.timeItemLarge, isSelected && styles.timeItemSelectedLarge]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedTime(time);
                }}
              >
                <Text style={[styles.timeTextLarge, isSelected && styles.timeTextSelectedLarge]}>
                  {time}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* New Date Summary */}
        <View style={styles.newDateSummary}>
          <Text style={styles.newDateSummaryLabel}>
            {t("lessonDetail.rescheduleSheet.newAppointment")}
          </Text>
          <Text style={styles.newDateSummaryValue}>
            {getDayName(selectedDate)}, {selectedDate.getDate()}. {getMonthName(selectedDate)}{" "}
            {t("lessonDetail.rescheduleSheet.at")} {selectedTime}{" "}
            {t("lessonDetail.rescheduleSheet.oclock")}
          </Text>
        </View>

        {/* Swipe to Reschedule */}
        <View style={styles.swipeActionContainerLarge}>
          <SwipeToAction
            label={t("lessonDetail.rescheduleSheet.swipeToReschedule")}
            onComplete={handleSwipeComplete}
            variant="primary"
            isLoading={isLoading}
          />
        </View>

        {/* Cancel Button */}
        <Pressable style={styles.secondaryButtonLarge} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>{t("common.cancel")}</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

// Loading skeleton component
function LessonDetailSkeleton() {
  const styles = useScreenStyles();

  return (
    <BlurredHeaderScreen title="" onBack={() => router.back()}>
      {/* Student Hero Skeleton */}
      <View style={styles.studentHero}>
        <Skeleton circle height={80} />
        <SkeletonText width={160} height={22} />
        <SkeletonBox width={100} height={32} borderRadius={16} />
      </View>

      {/* Quick Actions Skeleton */}
      <View style={styles.quickActionsRow}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={{ alignItems: "center", gap: 6 }}>
            <SkeletonBox width={48} height={48} borderRadius={24} />
            <SkeletonText width={40} height={12} />
          </View>
        ))}
      </View>

      {/* Lesson Summary Skeleton */}
      <View style={styles.lessonSummaryCard}>
        <View style={{ flexDirection: "row", gap: 10, marginBottom: 12 }}>
          <SkeletonBox width={140} height={36} borderRadius={10} />
          <SkeletonBox width={60} height={32} borderRadius={8} />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <SkeletonBox width={16} height={16} borderRadius={4} />
          <SkeletonText width={80} height={14} />
          <SkeletonBox width={16} height={16} borderRadius={4} />
          <SkeletonText width={100} height={14} />
        </View>
      </View>

      {/* Info Card Skeleton */}
      <View style={styles.infoCard}>
        <SkeletonText width={120} height={16} style={{ marginBottom: 16 }} />
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.infoRow, { marginBottom: 16 }]}>
            <SkeletonBox width={36} height={36} borderRadius={10} />
            <View style={{ marginLeft: 14, flex: 1 }}>
              <SkeletonText width={80} height={12} style={{ marginBottom: 4 }} />
              <SkeletonText width="80%" height={14} />
            </View>
          </View>
        ))}
      </View>

      {/* Route Card Skeleton */}
      <View style={styles.routeCard}>
        <SkeletonText width={100} height={16} style={{ marginBottom: 16 }} />
        <SkeletonBox width="100%" height={160} borderRadius={12} />
      </View>
    </BlurredHeaderScreen>
  );
}

// Helper to get lesson type label
function getLessonTypeLabel(type: string): string {
  const typeLabels: Record<string, string> = {
    NORMAL: "Normale Fahrstunde",
    HIGHWAY: "Autobahnfahrt",
    OVERLAND: "Überlandfahrt",
    NIGHT: "Nachtfahrt",
    SPECIAL: "Sonderfahrt",
    EXAM: "Prüfungsvorbereitung",
    FIRST: "Erste Fahrstunde",
    PARKING: "Einparken",
    CITY: "Stadtfahrt",
    BASIC: "Grundfahrübungen",
  };
  return typeLabels[type.toUpperCase()] || type;
}

// Helper to format duration
function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} Min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return `${hours} ${hours === 1 ? "Stunde" : "Stunden"}`;
  }
  return `${hours}${remainingMinutes > 0 ? `,${remainingMinutes}` : ""} Stunden`;
}

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Feedback hooks
  const { showSuccess, showError, showWarning, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Mobile restrictions
  const { lessonManagementMode } = useMobileRestrictions();
  const isReadOnly = lessonManagementMode === "READ_ONLY";

  const instructorId = user?.entityId || "";

  // Fetch lesson data
  const {
    data: lessons,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [...instructorQueryKeys.appointments(instructorId), "lesson", id],
    queryFn: () => instructorApi.getAppointments(instructorId),
    enabled: !!instructorId && !!id,
    staleTime: 1000 * 60 * 2,
  });

  // Find the specific lesson by ID
  const lesson = useMemo(() => {
    if (!lessons || !id) return null;
    return lessons.find((l) => l.id === id) || null;
  }, [lessons, id]);

  // Bottom sheet states
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showCancelSheet, setShowCancelSheet] = useState(false);
  const [showRescheduleSheet, setShowRescheduleSheet] = useState(false);
  const [showCompletionSheet, setShowCompletionSheet] = useState(false);
  const [showNoShowSheet, setShowNoShowSheet] = useState(false);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const headerTranslate = useRef(new Animated.Value(20)).current;
  const infoCardAnim = useRef(new Animated.Value(0)).current;
  const routeCardAnim = useRef(new Animated.Value(0)).current;

  // Derived lesson display data
  const lessonDisplay = useMemo(() => {
    if (!lesson) return null;

    const startDate = parseISO(lesson.start);
    const endDate = parseISO(lesson.end);
    const durationMinutes = differenceInMinutes(endDate, startDate);
    const now = new Date();
    const isFuture = startDate > now;

    // Can start lesson: 15 minutes before scheduled start time and status is PLANNED
    const minutesUntilStart = differenceInMinutes(startDate, now);
    const canStart =
      lesson.status === "PLANNED" && minutesUntilStart <= 15 && minutesUntilStart >= -30;

    // Status flags
    const isInProgress = lesson.status === "IN_PROGRESS";
    const isCompleted = lesson.status === "COMPLETED";
    const isCancelled = lesson.status === "CANCELLED";
    const isNoShow = lesson.status === "NO_SHOW";

    const studentName = lesson.student
      ? `${lesson.student.first_name} ${lesson.student.last_name}`
      : t("lessonDetail.unknownStudent");

    // Format payment details if available
    const paymentDetails = lesson.payment_details
      ? {
          paymentType: lesson.payment_details.payment_type,
          paymentIntentId: lesson.payment_details.payment_intent_id,
          paidAt: lesson.payment_details.paid_at
            ? format(parseISO(lesson.payment_details.paid_at), "dd.MM.yyyy HH:mm", { locale: de })
            : null,
          amountPaid:
            typeof lesson.payment_details.amount_paid === "string"
              ? parseFloat(lesson.payment_details.amount_paid)
              : lesson.payment_details.amount_paid,
          shortReference: lesson.payment_details.payment_intent_id
            .replace("pi_", "")
            .slice(0, 8)
            .toUpperCase(),
        }
      : null;

    return {
      id: lesson.id,
      studentName,
      studentImage: lesson.student?.image?.url || null,
      studentPhone: lesson.student?.telephone || "",
      studentEmail: lesson.student?.email || "",
      studentId: lesson.student_id,
      type: lesson.type.toLowerCase(),
      typeLabel: getLessonTypeLabel(lesson.type),
      date: format(startDate, "EEEE, dd. MMMM yyyy", { locale: de }),
      shortDate: format(startDate, "dd.MM.yyyy", { locale: de }),
      time: `${format(startDate, "HH:mm")} - ${format(endDate, "HH:mm")} Uhr`,
      startTime: format(startDate, "HH:mm"),
      endTime: format(endDate, "HH:mm"),
      duration: formatDuration(durationMinutes),
      durationMinutes,
      pickupLocation: lesson.pickup_location || t("lessonDetail.noLocation"),
      hasPickupLocation: !!lesson.pickup_location,
      vehicle: lesson.vehicle?.name || t("lessonDetail.noVehicle"),
      licensePlate: lesson.vehicle?.license_plate || "-",
      hasVehicle: !!lesson.vehicle,
      className: lesson.class?.name || "-",
      hasClass: !!lesson.class,
      notes: lesson.notes || "",
      instructorNotes: lesson.instructor_notes || "",
      hasNotes: !!(lesson.notes || lesson.instructor_notes),
      price: lesson.price,
      units: lesson.units,
      // If price is zero or not set, consider it paid (nothing to pay = paid)
      // Handle both number 0 and string "0" cases
      isPaid: lesson.is_paid || !lesson.price || Number(lesson.price) === 0,
      status: lesson.status,
      isFuture,
      canStart,
      isInProgress,
      isCompleted,
      isCancelled,
      isNoShow,
      minutesUntilStart,
      paymentDetails,
    };
  }, [lesson, t]);

  // Entry animations
  useEffect(() => {
    if (lessonDisplay) {
      Animated.stagger(STAGGER_DELAY, [
        Animated.parallel([
          Animated.timing(headerAnim, {
            toValue: 1,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
          Animated.timing(headerTranslate, {
            toValue: 0,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(infoCardAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(routeCardAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [lessonDisplay, headerAnim, headerTranslate, infoCardAnim, routeCardAnim]);

  // Handle more button press
  const handleMorePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowMoreOptions(true);
  }, []);

  // Handle call student
  const handleCallStudent = useCallback(async () => {
    if (lessonDisplay?.studentPhone) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const phoneNumber = lessonDisplay.studentPhone.replace(/\s/g, "");

      const confirmed = await confirm({
        type: "info",
        title: t("lessonDetail.callStudent"),
        message: t("lessonDetail.callStudentConfirm", { name: lessonDisplay.studentName }),
        confirmText: t("common.call"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        Linking.openURL(`tel:${phoneNumber}`).catch(() => {
          showError({
            title: t("common.error"),
            message: t("lessonDetail.callError"),
          });
        });
      }
    }
  }, [lessonDisplay?.studentPhone, lessonDisplay?.studentName, t, confirm, showError]);

  // Handle email student
  const handleEmailStudent = useCallback(() => {
    if (lessonDisplay?.studentEmail) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Linking.openURL(`mailto:${lessonDisplay.studentEmail}`).catch(() => {
        showError({
          title: t("common.error"),
          message: t("lessonDetail.emailError"),
        });
      });
    }
  }, [lessonDisplay?.studentEmail, t, showError]);

  // Handle contact - navigate to student profile
  const handleContact = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (lesson?.student_id) {
      router.push({
        pathname: "/(instructor)/(tabs)/students/[id]",
        params: { id: lesson.student_id },
      });
    }
  }, [lesson?.student_id]);

  // Handle cancel confirm
  const handleCancelConfirm = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  }, []);

  // Handle reschedule confirm
  const handleRescheduleConfirm = useCallback((_date: Date, _time: string) => {
    // TODO: API call to reschedule with _date and _time
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  }, []);

  // Handle no-show confirm
  const handleNoShowConfirm = useCallback(() => {
    // TODO: API call to mark lesson as no-show
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    router.back();
  }, []);

  // Handle mark complete button press - opens completion sheet
  const handleMarkCompletePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowCompletionSheet(true);
  }, []);

  // Handle completion with data (including optional payment intent ID)
  const handleComplete = useCallback(
    async (data: {
      mileage: string;
      remarks: string;
      signature: string;
      paymentIntentId?: string;
    }) => {
      if (!lessonDisplay?.id) {
        showError({
          title: t("common.error"),
          message: t("lessonDetail.completion.errorMessage"),
        });
        throw new Error("Lesson ID not available");
      }

      try {
        // data.signature is now a PNG data URI from react-native-view-shot
        // Format: data:image/png;base64,<base64data>

        // Call the completion API with optional payment intent ID for reconciliation
        await completeAppointment(lessonDisplay.id, {
          vehicle_mileage: data.mileage || undefined,
          instructor_notes: data.remarks || undefined,
          signatureBase64: data.signature,
          paymentIntentId: data.paymentIntentId,
        });

        // Only close the completion sheet if Tap to Pay was NOT used
        // When Tap to Pay is used, the sheet closes when user clicks Done on PaymentSuccessSheet
        if (!data.paymentIntentId) {
          setShowCompletionSheet(false);
        }

        // Invalidate appointments cache and refetch to update the UI immediately
        await queryClient.invalidateQueries({
          queryKey: instructorQueryKeys.appointments(instructorId),
        });

        // Refetch the current lesson data to show updated status
        await refetch();

        // Only show success feedback if Tap to Pay was NOT used
        // When Tap to Pay is used, PaymentSuccessSheet already provides the feedback
        if (!data.paymentIntentId) {
          showSuccess({
            title: t("lessonDetail.completion.successTitle"),
            message: t("lessonDetail.completion.successMessage"),
          });
        }
      } catch (error) {
        // When Tap to Pay is used, let handleCollectPayment handle the error
        // It will show the error in the payment section of the completion sheet
        if (data.paymentIntentId) {
          throw error;
        }

        // For non-payment completion, close sheet and show error feedback
        setShowCompletionSheet(false);

        // Wait for sheet close animation before showing error modal
        // This prevents modal race conditions that can freeze the UI
        await new Promise((resolve) => setTimeout(resolve, 350));

        // Show error feedback with actual error message from backend
        const errorMessage = getErrorMessage(error);
        showError({
          title: t("common.error"),
          message: errorMessage || t("lessonDetail.completion.errorMessage"),
        });
        throw error; // Re-throw so the sheet can handle loading state
      }
    },
    [lessonDisplay?.id, instructorId, queryClient, refetch, t, showSuccess, showError]
  );

  // Handle view map - opens native maps app with pickup location
  const handleViewMap = useCallback(() => {
    if (!lessonDisplay?.hasPickupLocation) {
      showWarning({
        title: t("lessonDetail.noLocationTitle"),
        message: t("lessonDetail.noLocationMessage"),
      });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const address = encodeURIComponent(lessonDisplay.pickupLocation);

    // Platform-specific map URL
    const mapUrl = Platform.select({
      ios: `maps://maps.apple.com/?q=${address}`,
      android: `geo:0,0?q=${address}`,
      default: `https://www.google.com/maps/search/?api=1&query=${address}`,
    });

    Linking.canOpenURL(mapUrl).then((supported) => {
      if (supported) {
        Linking.openURL(mapUrl);
      } else {
        // Fallback to Google Maps web URL
        Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${address}`).catch(() => {
          showError({
            title: t("common.error"),
            message: t("lessonDetail.mapError"),
          });
        });
      }
    });
  }, [lessonDisplay, t, showWarning, showError]);

  // Loading state
  if (isLoading) {
    return <LessonDetailSkeleton />;
  }

  // Error or not found state
  if (error || !lessonDisplay) {
    return (
      <BlurredHeaderScreen
        title={t("lessonDetail.title")}
        onBack={() => router.back()}
        scrollable={false}
      >
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>{t("lessonDetail.notFound")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  const typeColor = LESSON_TYPE_COLORS[lessonDisplay.type] || {
    bg: colors.primary,
    text: "#FFFFFF",
  };

  return (
    <BlurredHeaderScreen
      title={t("lessonDetail.title")}
      onBack={() => router.back()}
      scrollable={false}
      contentPadding={0}
      rightElement={
        !isReadOnly ? (
          <Pressable style={styles.moreButton} onPress={handleMorePress}>
            <MoreHorizontal size={20} color={colors.text} />
          </Pressable>
        ) : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
      >
        {/* Student Hero Section */}
        <Animated.View
          style={[
            styles.studentHero,
            {
              opacity: headerAnim,
              transform: [{ translateY: headerTranslate }],
            },
          ]}
        >
          <Pressable onPress={handleContact} style={styles.avatarContainer}>
            <Avatar
              source={lessonDisplay.studentImage}
              name={lessonDisplay.studentName}
              size="xl"
            />
          </Pressable>
          <Pressable onPress={handleContact}>
            <Text style={styles.studentNameCentered} numberOfLines={2}>
              {lessonDisplay.studentName}
            </Text>
          </Pressable>
          {/* Status Badge */}
          <View
            style={[
              styles.statusBadgeLarge,
              lessonDisplay.isCompleted && styles.statusBadgeCompleted,
              lessonDisplay.isCancelled && styles.statusBadgeCancelled,
              lessonDisplay.isNoShow && styles.statusBadgeNoShow,
              lessonDisplay.isInProgress && styles.statusBadgeInProgress,
              lessonDisplay.status === "PLANNED" && styles.statusBadgePlanned,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeTextLarge,
                (lessonDisplay.isCompleted ||
                  lessonDisplay.isCancelled ||
                  lessonDisplay.isNoShow ||
                  lessonDisplay.isInProgress) &&
                  styles.statusBadgeTextLight,
              ]}
            >
              {lessonDisplay.isCompleted && t("lessonDetail.statusCompleted")}
              {lessonDisplay.isCancelled && t("lessonDetail.statusCancelled")}
              {lessonDisplay.isNoShow && t("lessonDetail.statusNoShow")}
              {lessonDisplay.isInProgress && t("lessonDetail.statusInProgress")}
              {lessonDisplay.status === "PLANNED" && t("lessonDetail.statusPlanned")}
            </Text>
          </View>
        </Animated.View>

        {/* Quick Contact Actions */}
        <Animated.View style={[styles.quickActionsRow, { opacity: headerAnim }]}>
          {lessonDisplay.studentPhone && (
            <Pressable
              style={({ pressed }) => [styles.quickActionButton, pressed && { opacity: 0.7 }]}
              onPress={handleCallStudent}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.success + "15" }]}>
                <Phone size={20} color={colors.success} />
              </View>
              <Text style={styles.quickActionLabel}>{t("common.call")}</Text>
            </Pressable>
          )}
          {lessonDisplay.studentEmail && (
            <Pressable
              style={({ pressed }) => [styles.quickActionButton, pressed && { opacity: 0.7 }]}
              onPress={handleEmailStudent}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: colors.primary + "15" }]}>
                <Mail size={20} color={colors.primary} />
              </View>
              <Text style={styles.quickActionLabel}>{t("common.email")}</Text>
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [styles.quickActionButton, pressed && { opacity: 0.7 }]}
            onPress={handleContact}
          >
            <View style={[styles.quickActionIcon, { backgroundColor: colors.info + "15" }]}>
              <User size={20} color={colors.info} />
            </View>
            <Text style={styles.quickActionLabel}>{t("lessonDetail.profile")}</Text>
          </Pressable>
        </Animated.View>

        {/* Lesson Summary Card */}
        <Animated.View style={[styles.lessonSummaryCard, { opacity: headerAnim }]}>
          <View style={styles.lessonSummaryRow}>
            <View style={[styles.lessonTypeBadgeLarge, { backgroundColor: typeColor.bg }]}>
              <Text style={[styles.lessonTypeBadgeText, { color: typeColor.text }]}>
                {lessonDisplay.typeLabel}
              </Text>
            </View>
            {lessonDisplay.hasClass && lessonDisplay.className !== "-" && (
              <View style={[styles.classBadge, { backgroundColor: colors.info + "15" }]}>
                <Text style={[styles.classBadgeText, { color: colors.info }]}>
                  {t("lessonDetail.class")} {lessonDisplay.className}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.lessonSummaryDateRow}>
            <Calendar size={16} color={colors.textSecondary} />
            <Text style={styles.lessonSummaryDate}>{lessonDisplay.shortDate}</Text>
            <View style={styles.lessonSummaryDot} />
            <Clock size={16} color={colors.textSecondary} />
            <Text style={styles.lessonSummaryTime}>
              {lessonDisplay.startTime} - {lessonDisplay.endTime}
            </Text>
          </View>
        </Animated.View>

        {/* Lesson Information Card */}
        <Animated.View style={[styles.infoCard, { opacity: infoCardAnim }]}>
          <Text style={styles.cardTitle}>{t("lessonDetail.lessonInfo")}</Text>

          {/* Date & Time */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Calendar size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.dateTime")}</Text>
              <Text style={styles.infoValue}>{lessonDisplay.date}</Text>
              <Text style={styles.infoValueSecondary}>{lessonDisplay.time}</Text>
            </View>
          </View>

          {/* Duration */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Clock size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.duration")}</Text>
              <Text style={styles.infoValue}>{lessonDisplay.duration}</Text>
            </View>
          </View>

          {/* Pickup Location */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <MapPin size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.pickupLocation")}</Text>
              <Text style={styles.infoValue}>{lessonDisplay.pickupLocation}</Text>
            </View>
          </View>

          {/* Vehicle */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Car size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.vehicle")}</Text>
              <Text style={styles.infoValue}>
                {lessonDisplay.vehicle}
                {lessonDisplay.licensePlate !== "-" && `  •  ${lessonDisplay.licensePlate}`}
              </Text>
            </View>
          </View>

          {/* Price & Payment */}
          {typeof lessonDisplay.price === "number" && (
            <View style={styles.infoRow}>
              <View style={styles.infoIconContainer}>
                <Euro size={18} color={colors.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t("lessonDetail.price")}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.infoValue}>{lessonDisplay.price.toFixed(2)} €</Text>
                  <View
                    style={[
                      styles.paymentBadge,
                      lessonDisplay.isPaid ? styles.paymentBadgePaid : styles.paymentBadgeUnpaid,
                    ]}
                  >
                    <CreditCard
                      size={12}
                      color={lessonDisplay.isPaid ? colors.success : colors.warning}
                    />
                    <Text
                      style={[
                        styles.paymentBadgeText,
                        { color: lessonDisplay.isPaid ? colors.success : colors.warning },
                      ]}
                    >
                      {lessonDisplay.isPaid ? t("lessonDetail.paid") : t("lessonDetail.unpaid")}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Notes */}
          {lessonDisplay.hasNotes && (
            <View style={styles.infoRow}>
              <View style={styles.infoIconContainer}>
                <FileText size={18} color={colors.primary} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t("lessonDetail.specialNotes")}</Text>
                {lessonDisplay.notes && (
                  <Text style={styles.infoValueMultiline}>{lessonDisplay.notes}</Text>
                )}
                {lessonDisplay.instructorNotes && (
                  <Text style={[styles.infoValueMultiline, { marginTop: 4 }]}>
                    {t("lessonDetail.instructorNotes")}: {lessonDisplay.instructorNotes}
                  </Text>
                )}
              </View>
            </View>
          )}
        </Animated.View>

        {/* Payment Status Card - Always shown */}
        <Animated.View style={[styles.infoCard, styles.paymentCard, { opacity: routeCardAnim }]}>
          <Text style={styles.cardTitle}>{t("lessonDetail.paymentStatus")}</Text>

          {/* Payment Status Row */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Euro size={18} color={lessonDisplay.isPaid ? colors.success : colors.warning} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.status")}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View
                  style={[
                    styles.paymentStatusBadge,
                    {
                      backgroundColor: lessonDisplay.isPaid
                        ? colors.success + "20"
                        : colors.warning + "20",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.paymentStatusText,
                      { color: lessonDisplay.isPaid ? colors.success : colors.warning },
                    ]}
                  >
                    {lessonDisplay.isPaid ? t("lessonDetail.paid") : t("lessonDetail.unpaid")}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Show payment details if paid via Stripe */}
          {lessonDisplay.isPaid && lessonDisplay.paymentDetails && (
            <>
              {/* Payment Method */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <CreditCard size={18} color={colors.success} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>{t("lessonDetail.paymentMethod")}</Text>
                  <Text style={styles.infoValue}>
                    {lessonDisplay.paymentDetails.paymentType === "TAP_TO_PAY"
                      ? t("lessonDetail.tapToPay")
                      : lessonDisplay.paymentDetails.paymentType === "ONLINE"
                        ? t("lessonDetail.onlinePayment")
                        : lessonDisplay.paymentDetails.paymentType === "CARD"
                          ? t("lessonDetail.cardPayment")
                          : lessonDisplay.paymentDetails.paymentType === "SEPA"
                            ? t("lessonDetail.sepaPayment")
                            : lessonDisplay.paymentDetails.paymentType}
                  </Text>
                </View>
              </View>

              {/* Payment Date */}
              {lessonDisplay.paymentDetails.paidAt && (
                <View style={styles.infoRow}>
                  <View style={styles.infoIconContainer}>
                    <Clock size={18} color={colors.success} />
                  </View>
                  <View style={styles.infoContent}>
                    <Text style={styles.infoLabel}>{t("lessonDetail.paidAt")}</Text>
                    <Text style={styles.infoValue}>{lessonDisplay.paymentDetails.paidAt}</Text>
                  </View>
                </View>
              )}

              {/* Amount Paid */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <Euro size={18} color={colors.success} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>{t("lessonDetail.amountPaid")}</Text>
                  <Text style={[styles.infoValue, { color: colors.success }]}>
                    {lessonDisplay.paymentDetails.amountPaid.toFixed(2)} €
                  </Text>
                </View>
              </View>

              {/* Reference */}
              <View style={styles.infoRow}>
                <View style={styles.infoIconContainer}>
                  <FileText size={18} color={colors.textSecondary} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>{t("lessonDetail.paymentReference")}</Text>
                  <Text
                    style={[
                      styles.infoValue,
                      { fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace" },
                    ]}
                  >
                    {lessonDisplay.paymentDetails.shortReference}
                  </Text>
                </View>
              </View>
            </>
          )}

          {/* Refund history for this payment */}
          {lessonDisplay.isPaid && lessonDisplay.paymentDetails?.paymentIntentId && (
            <RefundSection paymentIntentId={lessonDisplay.paymentDetails.paymentIntentId} />
          )}

          {/* Show lesson price for unpaid lessons */}
          {!lessonDisplay.isPaid && lessonDisplay.price && (
            <View style={styles.infoRow}>
              <View style={styles.infoIconContainer}>
                <CreditCard size={18} color={colors.warning} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>{t("lessonDetail.amountDue")}</Text>
                <Text style={[styles.infoValue, { color: colors.warning }]}>
                  {lessonDisplay.price} €
                </Text>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Instructor Remarks Card - Only shown for completed lessons with remarks */}
        {lessonDisplay.isCompleted && lessonDisplay.instructorNotes && (
          <Animated.View style={[styles.infoCard, styles.remarksCard, { opacity: routeCardAnim }]}>
            <View style={styles.remarksHeader}>
              <View style={styles.remarksIconContainer}>
                <MessageCircle size={20} color={colors.primary} />
              </View>
              <Text style={styles.cardTitle}>{t("lessonDetail.instructorRemarks")}</Text>
            </View>
            <View style={styles.remarksContent}>
              <Text style={styles.remarksText}>{lessonDisplay.instructorNotes}</Text>
            </View>
          </Animated.View>
        )}

        {/* Pickup Location / Route Card */}
        {lessonDisplay.hasPickupLocation && (
          <Animated.View style={[styles.routeCard, { opacity: routeCardAnim }]}>
            <Text style={styles.cardTitle}>{t("lessonDetail.pickupLocation")}</Text>

            {/* Map Placeholder - Clickable */}
            <Pressable
              style={({ pressed }) => [
                styles.mapPlaceholder,
                pressed && styles.mapPlaceholderPressed,
              ]}
              onPress={handleViewMap}
            >
              <MapPin size={32} color={colors.primary} />
              <Text style={styles.mapPlaceholderText} numberOfLines={2}>
                {lessonDisplay.pickupLocation}
              </Text>
              <Text style={styles.mapPlaceholderHint}>{t("lessonDetail.tapToOpenMaps")}</Text>
            </Pressable>

            {/* Open in Maps Button */}
            <Pressable
              style={({ pressed }) => [
                styles.viewMapButton,
                pressed && styles.viewMapButtonPressed,
              ]}
              onPress={handleViewMap}
            >
              <Map size={18} color="#FFFFFF" />
              <Text style={styles.viewMapButtonText}>{t("lessonDetail.openInMaps")}</Text>
            </Pressable>
          </Animated.View>
        )}
      </ScrollView>

      {/* Bottom Action - Button that opens completion flow (hidden in read-only mode) */}
      {!isReadOnly &&
        lessonDisplay.status !== "COMPLETED" &&
        lessonDisplay.status !== "CANCELLED" && (
          <View style={styles.bottomAction}>
            {lessonDisplay.isFuture ? (
              <View style={[styles.completeButton, styles.completeButtonDisabled]}>
                <Clock size={20} color={colors.textSecondary} />
                <Text style={styles.completeButtonTextDisabled}>
                  {t("lessonDetail.futureLesson")}
                </Text>
              </View>
            ) : (
              <Pressable style={styles.completeButton} onPress={handleMarkCompletePress}>
                <CheckCircle size={20} color="#FFFFFF" />
                <Text style={styles.completeButtonText}>{t("lessonDetail.markAsComplete")}</Text>
              </Pressable>
            )}
          </View>
        )}

      {/* More Options Sheet */}
      <MoreOptionsSheet
        visible={showMoreOptions}
        onClose={() => setShowMoreOptions(false)}
        onReschedule={() => setShowRescheduleSheet(true)}
        onCancel={() => setShowCancelSheet(true)}
        onContact={handleContact}
        onNoShow={() => setShowNoShowSheet(true)}
        lessonStatus={lessonDisplay.status}
        isFuture={lessonDisplay.isFuture}
      />

      {/* Cancel Lesson Sheet */}
      <CancelLessonSheet
        visible={showCancelSheet}
        onClose={() => setShowCancelSheet(false)}
        onConfirm={handleCancelConfirm}
        studentName={lessonDisplay.studentName}
      />

      {/* Reschedule Lesson Sheet */}
      <RescheduleLessonSheet
        visible={showRescheduleSheet}
        onClose={() => setShowRescheduleSheet(false)}
        onConfirm={handleRescheduleConfirm}
        currentDate={lessonDisplay.date}
        currentTime={lessonDisplay.time}
      />

      {/* Lesson Completion Sheet */}
      <LessonCompletionSheet
        visible={showCompletionSheet}
        onClose={() => setShowCompletionSheet(false)}
        onComplete={handleComplete}
        studentName={lessonDisplay.studentName}
        studentId={lessonDisplay.studentId}
        appointmentId={lessonDisplay.id}
        lessonPrice={lessonDisplay.price}
        isPaid={lessonDisplay.isPaid}
      />

      {/* No-Show Sheet */}
      <NoShowSheet
        visible={showNoShowSheet}
        onClose={() => setShowNoShowSheet(false)}
        onConfirm={handleNoShowConfirm}
        studentName={lessonDisplay.studentName}
      />

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
    paddingHorizontal: 16,
  },
  moreButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  // Not Found
  notFoundContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notFoundText: {
    fontSize: 16,
    color: colors.textSecondary,
  },

  // Student Hero Section
  studentHero: {
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  avatarContainer: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  studentNameCentered: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },

  // Status Badge (Large for hero)
  statusBadgeLarge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  statusBadgePlanned: {
    backgroundColor: colors.info + "20",
  },
  statusBadgeInProgress: {
    backgroundColor: colors.primary,
  },
  statusBadgeCompleted: {
    backgroundColor: colors.success,
  },
  statusBadgeCancelled: {
    backgroundColor: colors.error,
  },
  statusBadgeNoShow: {
    backgroundColor: colors.warning,
  },
  statusBadgeTextLarge: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.info,
  },
  statusBadgeTextLight: {
    color: "#FFFFFF",
  },

  // Lesson Summary Card
  lessonSummaryCard: {
    backgroundColor: colors.surface,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  lessonSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  lessonTypeBadgeLarge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  lessonTypeBadgeText: {
    fontSize: 14,
    fontWeight: "600",
  },
  classBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  classBadgeText: {
    fontSize: 13,
    fontWeight: "600",
  },
  lessonSummaryDateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  lessonSummaryDate: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  lessonSummaryDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textSecondary,
  },
  lessonSummaryTime: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },

  // Quick Actions Row
  quickActionsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  quickActionButton: {
    alignItems: "center",
    gap: 6,
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
  },

  // Price Row
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  paymentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  paymentBadgePaid: {
    backgroundColor: colors.success + "15",
  },
  paymentBadgeUnpaid: {
    backgroundColor: colors.warning + "15",
  },
  paymentBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  paymentStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  paymentStatusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  paymentCard: {
    marginTop: 16,
  },

  // Instructor Remarks Card
  remarksCard: {
    marginTop: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  remarksHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  remarksIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  remarksContent: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
  },
  remarksText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
    fontStyle: "italic",
  },

  // Info Card
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 16,
  },
  infoIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary + "12",
    alignItems: "center",
    justifyContent: "center",
  },
  infoContent: {
    flex: 1,
    marginLeft: 14,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  infoValueSecondary: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  infoValueMultiline: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },

  // Route Card
  routeCard: {
    backgroundColor: colors.surface,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  mapPlaceholder: {
    height: 140,
    backgroundColor: colors.primary + "08",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.primary + "20",
    borderStyle: "dashed",
    gap: 8,
    paddingHorizontal: 16,
  },
  mapPlaceholderPressed: {
    backgroundColor: colors.primary + "15",
  },
  mapPlaceholderText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
  },
  mapPlaceholderHint: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  viewMapButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 999,
  },
  viewMapButtonPressed: {
    opacity: 0.8,
  },
  viewMapButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  // Bottom Action
  bottomAction: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  completeButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 30,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  completeButtonDisabled: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  completeButtonTextDisabled: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  // More Options Sheet
  optionsContainer: {
    gap: 8,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  optionItemPressed: {
    opacity: 0.7,
  },
  optionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optionContent: {
    flex: 1,
    marginLeft: 14,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  optionDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },

  // Action Sheet Content - Taller versions
  actionSheetContentTall: {
    alignItems: "center",
    paddingTop: 12,
    minHeight: SCREEN_HEIGHT * 0.55,
  },
  actionSheetIconLarge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  actionSheetTitleLarge: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  actionSheetDescriptionLarge: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  infoBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 16,
  },
  infoBoxTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12,
  },
  infoBoxItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  infoBoxDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
  },
  infoBoxText: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
  },
  warningBoxLarge: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: colors.warning + "15",
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 28,
    width: "100%",
  },
  warningTextLarge: {
    flex: 1,
    fontSize: 14,
    color: colors.warning,
    fontWeight: "500",
    lineHeight: 20,
  },
  currentDateBoxLarge: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    backgroundColor: colors.background,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 24,
    width: "100%",
  },
  currentDateContent: {
    flex: 1,
  },
  currentDateLabelLarge: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  currentDateValueLarge: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  currentTimeValue: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  selectionLabelLarge: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    alignSelf: "flex-start",
    marginBottom: 14,
  },
  dateScrollContainerLarge: {
    gap: 12,
    marginBottom: 24,
    paddingRight: 16,
  },
  dateItemLarge: {
    width: 72,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.background,
    alignItems: "center",
  },
  dateItemSelectedLarge: {
    backgroundColor: colors.primary,
  },
  dateDayNameLarge: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  dateNumberLarge: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  dateMonthLarge: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    marginTop: 2,
  },
  dateTextSelectedLarge: {
    color: "#FFFFFF",
  },
  timeScrollContainerLarge: {
    gap: 10,
    marginBottom: 24,
    paddingRight: 16,
  },
  timeItemLarge: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  timeItemSelectedLarge: {
    backgroundColor: colors.primary,
  },
  timeTextLarge: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
  },
  timeTextSelectedLarge: {
    color: "#FFFFFF",
  },
  newDateSummary: {
    backgroundColor: colors.success + "15",
    borderRadius: 12,
    padding: 14,
    width: "100%",
    marginBottom: 24,
  },
  newDateSummaryLabel: {
    fontSize: 12,
    color: colors.success,
    marginBottom: 4,
  },
  newDateSummaryValue: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.success,
  },

  // Swipe Action Container
  swipeActionContainer: {
    width: "100%",
    marginBottom: 12,
  },
  swipeActionContainerLarge: {
    width: "100%",
    marginBottom: 16,
  },
  secondaryButtonLarge: {
    paddingVertical: 16,
    alignItems: "center",
    width: "100%",
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },

  // Completion Modal
  completionModalContainer: {
    flex: 1,
    justifyContent: "flex-end",
  },
  completionBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
  },
  completionBackdropPressable: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  completionSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    maxHeight: SCREEN_HEIGHT * 0.85,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  completionScrollContent: {
    paddingBottom: 20,
  },
  completionHandleContainer: {
    alignItems: "center",
    paddingVertical: 14,
  },
  completionHandle: {
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.border,
  },
  completionCloseButton: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  completionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  completionTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  completionSubtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 28,
  },
  inputSection: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 10,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  inputSuffix: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  textAreaWrapper: {
    alignItems: "flex-start",
    paddingVertical: 12,
  },
  textArea: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    minHeight: 100,
    width: "100%",
  },
  continueButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 999,
    marginTop: 8,
    marginBottom: 24,
  },
  continueButtonDisabled: {
    opacity: 0.5,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  backToInfoButton: {
    alignSelf: "flex-start",
    paddingVertical: 8,
    marginBottom: 8,
  },
  backToInfoText: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.primary,
  },

  // Signature
  signatureContainer: {
    marginBottom: 20,
  },
  signatureCanvasWrapper: {
    position: "relative",
  },
  signatureCanvas: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  signaturePlaceholder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  signaturePlaceholderText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  signatureClearButton: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  signatureLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 8,
  },
  summaryBox: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
    flex: 1,
    textAlign: "right",
  },

  // Payment Step Styles
  paymentAmountContainer: {
    alignItems: "center",
    marginVertical: 20,
    padding: 20,
    backgroundColor: colors.background,
    borderRadius: 16,
  },
  paymentAmountLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  paymentAmountValue: {
    fontSize: 36,
    fontWeight: "700",
    color: colors.text,
  },
  paymentErrorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.error + "15",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  paymentErrorText: {
    flex: 1,
    fontSize: 13,
    color: colors.error,
  },
  skipPaymentButton: {
    paddingVertical: 16,
    alignItems: "center",
  },
  skipPaymentText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textSecondary,
  },
}));
