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
  Share,
} from "react-native";
import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Calendar,
  Clock,
  MapPin,
  Car,
  FileText,
  Map,
  CheckCircle,
  MoreHorizontal,
  AlertTriangle,
  ChevronRight,
  MessageCircle,
  Gauge,
  Pen,
  X,
  Phone,
  Mail,
  Euro,
  CreditCard,
  User,
  Star,
} from "lucide-react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, differenceInMinutes } from "date-fns";
import { de } from "date-fns/locale";

import { useTranslation } from "@/i18n";
import { Avatar, BlurredHeaderScreen, SwipeToAction } from "@/components/ui";
import { useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { sanitizeMileage, sanitizeTextInput } from "@/utils/validation";
import {
  instructorApi,
  completeAppointment,
  checkAppointmentPaymentStatus,
} from "@/api/instructor.api";
import { getErrorMessage } from "@/api/client";
import { useAuth } from "@/hooks/useAuth";
import { instructorQueryKeys } from "@/hooks/useInstructorProfile";
import { useAdkSettings } from "@/hooks/useAdkProgress";
import { useAdkRating } from "@/hooks/useAdkRating";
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

import {
  SignatureCanvas,
  MoreOptionsSheet,
  CancelLessonSheet,
  NoShowSheet,
  RescheduleLessonSheet,
  LessonDetailSkeleton,
  useScreenStyles,
  LESSON_TYPE_COLORS,
  getLessonTypeLabel,
  formatDuration,
} from "@/components/instructor/lessons";
import type { SignatureCanvasRef } from "@/components/instructor/lessons";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// Unique ID for hiding the keyboard accessory view on iOS
const INPUT_ACCESSORY_VIEW_ID = "lesson-completion-input";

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
  vehicleCurrentMileage,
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
  vehicleCurrentMileage?: string | null;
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

  // Feedback hook for error alerts within the completion sheet
  const { showError: showCompletionError, FeedbackModalComponent: CompletionFeedbackModal } =
    useFeedback();

  // Mileage validation: prevent entering a value lower than the vehicle's current mileage
  const isMileageTooLow =
    !!mileage.trim() &&
    !!vehicleCurrentMileage &&
    parseInt(mileage, 10) < parseInt(vehicleCurrentMileage, 10);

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
      showCompletionError({
        title: t("common.error"),
        message: t("lessonDetail.completion.signatureRequired"),
      });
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
  }, [mileage, remarks, signaturePng, paymentIntentId, onComplete, t, showCompletionError]);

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
      showCompletionError({
        title: t("common.error"),
        message: t("lessonDetail.completion.signatureRequired"),
      });
      return;
    }

    // Clear any previous error
    setTranslatedPaymentError(null);

    // Check if payment already exists (e.g., from a previous failed completion)
    try {
      const paymentStatus2 = await checkAppointmentPaymentStatus(appointmentId || "");
      if (paymentStatus2.isPaid && paymentStatus2.paymentIntentId) {
        // Payment already exists — skip Stripe, go straight to completion
        setIsCompletingLesson(true);
        try {
          await onComplete({
            mileage,
            remarks: sanitizeTextInput(remarks),
            signature: signaturePng,
            paymentIntentId: paymentStatus2.paymentIntentId,
          });
          setIsCompletingLesson(false);
          handlePaymentSuccess(paymentStatus2.paymentIntentId);
        } catch (completeError) {
          setIsCompletingLesson(false);
          const errorMessage = getErrorMessage(completeError);
          setTranslatedPaymentError(errorMessage || t("lessonDetail.completion.errorMessage"));
        }
        return;
      }
    } catch {
      // If check fails, proceed with normal flow
    }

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
          // Payment succeeded but completion failed
          // Store the payment intent ID so retry skips payment
          setPaymentIntentId(result.paymentIntentId);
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
    showCompletionError,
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
                {/* Current mileage hint */}
                {vehicleCurrentMileage ? (
                  <Text style={styles.mileageHint}>
                    {t("lessonDetail.completion.currentMileage", {
                      mileage: parseInt(vehicleCurrentMileage, 10).toLocaleString("de-DE"),
                    })}
                  </Text>
                ) : (
                  <Text style={styles.mileageHint}>
                    {t("lessonDetail.completion.currentMileageUnknown")}
                  </Text>
                )}
                {/* Mileage too low error */}
                {isMileageTooLow && vehicleCurrentMileage && (
                  <Text style={styles.mileageError}>
                    {t("lessonDetail.completion.mileageTooLow", {
                      mileage: parseInt(vehicleCurrentMileage, 10).toLocaleString("de-DE"),
                    })}
                  </Text>
                )}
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
                style={[
                  styles.continueButton,
                  (!mileage.trim() || isMileageTooLow) && styles.continueButtonDisabled,
                ]}
                onPress={handleContinueToSignature}
                disabled={!mileage.trim() || isMileageTooLow}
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

              {/* Retry completion button - shows when payment succeeded but completion failed */}
              {paymentIntentId && translatedPaymentError && (
                <Pressable
                  style={[styles.retryCompletionButton, { backgroundColor: colors.primary }]}
                  onPress={async () => {
                    setTranslatedPaymentError(null);
                    setIsCompletingLesson(true);
                    try {
                      await onComplete({
                        mileage,
                        remarks: sanitizeTextInput(remarks),
                        signature: signaturePng ?? "",
                        paymentIntentId,
                      });
                      setIsCompletingLesson(false);
                      handlePaymentSuccess(paymentIntentId);
                    } catch (retryError) {
                      setIsCompletingLesson(false);
                      const errorMessage = getErrorMessage(retryError);
                      setTranslatedPaymentError(
                        errorMessage || t("lessonDetail.completion.errorMessage")
                      );
                    }
                  }}
                  disabled={isCompletingLesson}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontWeight: "600",
                      fontSize: 15,
                      textAlign: "center",
                    }}
                  >
                    {isCompletingLesson
                      ? t("common.loading")
                      : t("lessonDetail.payment.retryCompletion")}
                  </Text>
                </Pressable>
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

      <CompletionFeedbackModal />
    </Modal>
  );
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

  // ADK settings for post-lesson rating prompt
  const { settings: adkSettings } = useAdkSettings();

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
      vehicleCurrentMileage: lesson.vehicle?.current_millage || null,
      hasVehicle: !!lesson.vehicle,
      className: lesson.class?.name || "-",
      classId: lesson.class?.id || null,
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

  // ADK ratings for completed lessons
  const { ratings: adkRatings } = useAdkRating({
    appointmentId: lessonDisplay?.id || "",
    enabled: !!lessonDisplay?.isCompleted && !!adkSettings?.adkEnabled,
  });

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

  // Handle contact - navigate to student profile (standalone, outside tabs)
  const handleContact = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (lesson?.student_id) {
      router.push({
        pathname: "/(instructor)/students/[id]",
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

        // Navigate to ADK rating screen if enabled and lesson has a student + class
        if (
          adkSettings?.adkEnabled &&
          adkSettings?.promptAfterCompletion &&
          lessonDisplay?.studentId &&
          lessonDisplay?.classId
        ) {
          // Small delay to let the success feedback render first
          await new Promise((resolve) => setTimeout(resolve, 600));
          router.push({
            pathname: "/(instructor)/adk/rating",
            params: {
              appointmentId: lessonDisplay.id,
              studentId: lessonDisplay.studentId,
              classId: lessonDisplay.classId,
              studentName: lessonDisplay.studentName,
            },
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

        // Wait for the sheet Modal to fully dismiss (280ms animation + 320ms native dismiss buffer)
        // before opening the error modal. Opening two native Modals simultaneously on iOS
        // causes the UI thread to freeze.
        await new Promise((resolve) => setTimeout(resolve, 700));

        // Show error feedback with actual error message from backend
        const errorMessage = getErrorMessage(error);
        showError({
          title: t("common.error"),
          message: errorMessage || t("lessonDetail.completion.errorMessage"),
        });
        throw error; // Re-throw so the sheet can handle loading state
      }
    },
    [
      lessonDisplay?.id,
      lessonDisplay?.studentId,
      lessonDisplay?.classId,
      lessonDisplay?.studentName,
      instructorId,
      queryClient,
      refetch,
      t,
      showSuccess,
      showError,
      adkSettings?.adkEnabled,
      adkSettings?.promptAfterCompletion,
    ]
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
    <>
      <BlurredHeaderScreen
        title={t("lessonDetail.title")}
        onBack={() => router.back()}
        extraBottomPadding={140}
        rightElement={
          !isReadOnly ? (
            <Pressable style={styles.moreButton} onPress={handleMorePress}>
              <MoreHorizontal size={20} color={colors.text} />
            </Pressable>
          ) : undefined
        }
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

        {/* ADK Ratings Card - shown for completed lessons when ADK is enabled */}
        {lessonDisplay.isCompleted &&
          adkSettings?.adkEnabled &&
          lessonDisplay.studentId &&
          lessonDisplay.classId && (
            <Animated.View style={[styles.infoCard, { opacity: routeCardAnim, marginTop: 16 }]}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 0,
                }}
              >
                <Text style={[styles.cardTitle, { marginBottom: 0 }]}>
                  {t("lessonDetail.adkRating")}
                </Text>
                <Pressable
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({
                      pathname: "/(instructor)/adk/rating",
                      params: {
                        appointmentId: lessonDisplay.id,
                        studentId: lessonDisplay.studentId,
                        classId: lessonDisplay.classId,
                        studentName: lessonDisplay.studentName,
                      },
                    });
                  }}
                  style={({ pressed }) => [
                    { flexDirection: "row", alignItems: "center", gap: 4 },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Text style={{ fontSize: 14, fontWeight: "600", color: colors.primary }}>
                    {adkRatings.length > 0
                      ? t("lessonDetail.adkRatingDesc")
                      : t("lessonDetail.adkRating")}
                  </Text>
                  <ChevronRight size={16} color={colors.primary} />
                </Pressable>
              </View>

              {/* Existing ratings list */}
              {adkRatings.length > 0 ? (
                <View style={{ marginTop: 12 }}>
                  {adkRatings.map((rating) => (
                    <View key={rating.id} style={styles.adkRatingRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.infoValue, { fontSize: 14 }]} numberOfLines={1}>
                          {rating.topicNameDe}
                        </Text>
                      </View>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={12}
                            color={star <= rating.rating ? "#F59E0B" : colors.border}
                            fill={star <= rating.rating ? "#F59E0B" : "transparent"}
                          />
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={[styles.infoLabel, { marginTop: 8 }]}>
                  {t("adk.progress.noRatingsYet")}
                </Text>
              )}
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
      </BlurredHeaderScreen>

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
        onAdkRating={
          adkSettings?.adkEnabled && lessonDisplay.studentId && lessonDisplay.classId
            ? () => {
                router.push({
                  pathname: "/(instructor)/adk/rating",
                  params: {
                    appointmentId: lessonDisplay.id,
                    studentId: lessonDisplay.studentId,
                    classId: lessonDisplay.classId,
                    studentName: lessonDisplay.studentName,
                  },
                });
              }
            : undefined
        }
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
        vehicleCurrentMileage={lessonDisplay.vehicleCurrentMileage}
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
    </>
  );
}
