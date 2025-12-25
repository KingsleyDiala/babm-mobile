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
} from "react-native";
import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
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
  Image as ImageIcon,
  AlertTriangle,
  ChevronRight,
  MessageCircle,
  Gauge,
  Pen,
  RotateCcw,
  X,
} from "lucide-react-native";
import Svg, { Path, G } from "react-native-svg";

import { useTranslation } from "@/i18n";
import { Avatar, ScreenHeader, BottomSheet, SwipeToAction } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import {
  sanitizeMileage,
  sanitizeTextInput,
  sanitizeSvgPath,
  isValidSvgPath,
} from "@/utils/validation";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Unique ID for hiding the keyboard accessory view on iOS
const INPUT_ACCESSORY_VIEW_ID = "lesson-completion-input";

// Signature canvas dimensions (matching admin panel: 600x170)
const SIGNATURE_WIDTH = SCREEN_WIDTH - 48;
const SIGNATURE_HEIGHT = 170;

// Mock lesson data
const MOCK_LESSONS: Record<
  string,
  {
    id: string;
    studentName: string;
    studentImage: string | null;
    studentPhone: string;
    type: string;
    typeLabel: string;
    date: string;
    time: string;
    duration: string;
    pickupLocation: string;
    vehicle: string;
    licensePlate: string;
    notes: string;
    routeDistance: string;
    status: string;
  }
> = {
  "1": {
    id: "1",
    studentName: "Sarah Jenkins",
    studentImage: null,
    studentPhone: "+49 30 1234 5678",
    type: "highway",
    typeLabel: "Autobahnfahren",
    date: "Donnerstag, 26. Oktober 2024",
    time: "14:00 - 16:00 Uhr",
    duration: "2 Stunden",
    pickupLocation: "Oak Street 456, Innenstadt",
    vehicle: "Honda Civic 2023",
    licensePlate: "ABC-1234",
    notes:
      "Schüler bevorzugt Autobahnübung auf I-280. Fokus auf Spurwechsel und gleichmäßige Geschwindigkeit.",
    routeDistance: "45 km",
    status: "confirmed",
  },
  "2": {
    id: "2",
    studentName: "Michael Torres",
    studentImage: null,
    studentPhone: "+49 30 2345 6789",
    type: "parking",
    typeLabel: "Parallelparken",
    date: "Freitag, 27. Oktober 2024",
    time: "10:00 - 11:30 Uhr",
    duration: "1,5 Stunden",
    pickupLocation: "Stadtzentrum, Hauptstraße",
    vehicle: "VW Golf 2022",
    licensePlate: "DEF-5678",
    notes: "Fokus auf Parallelparken und Einparken in enge Parklücken.",
    routeDistance: "15 km",
    status: "pending",
  },
  "3": {
    id: "3",
    studentName: "Emma Wilson",
    studentImage: null,
    studentPhone: "+49 30 3456 7890",
    type: "first",
    typeLabel: "Erste Fahrstunde",
    date: "Samstag, 28. Oktober 2024",
    time: "15:00 - 16:00 Uhr",
    duration: "1 Stunde",
    pickupLocation: "Wohngebiet, Berliner Straße",
    vehicle: "Toyota Yaris 2023",
    licensePlate: "GHI-9012",
    notes: "Erste Fahrstunde. Einführung in Fahrzeugbedienung und Grundlagen.",
    routeDistance: "10 km",
    status: "confirmed",
  },
};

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
function SignatureCanvas({
  onSave,
  onClear,
  onSigningStart,
  onSigningEnd,
  placeholderText,
  labelText,
}: {
  onSave: (paths: string) => void;
  onClear: () => void;
  onSigningStart?: () => void;
  onSigningEnd?: () => void;
  placeholderText: string;
  labelText: string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const [paths, setPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<string>("");
  const currentPathRef = useRef<string>("");
  const pathsRef = useRef<string[]>([]);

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
}

// Lesson Completion Sheet with mileage, remarks, and signature
function LessonCompletionSheet({
  visible,
  onClose,
  onComplete,
  studentName,
}: {
  visible: boolean;
  onClose: () => void;
  onComplete: (data: { mileage: string; remarks: string; signature: string }) => void;
  studentName: string;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [mileage, setMileage] = useState("");
  const [remarks, setRemarks] = useState("");
  const [signature, setSignature] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState<"info" | "signature">("info");
  const [isSigning, setIsSigning] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Animation values
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const [isVisible, setIsVisible] = useState(false);

  // Pan responder for drag to close
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 10,
        onPanResponderMove: (_, gestureState) => {
          if (gestureState.dy > 0) {
            slideAnim.setValue(gestureState.dy);
          }
        },
        onPanResponderRelease: (_, gestureState) => {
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
      setSignature("");
      setIsLoading(false);
      onClose();
    });
  }, [slideAnim, backdropAnim, onClose]);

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
    }
  }, [visible, slideAnim, backdropAnim]);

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
    if (!signature) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    // Validate and sanitize signature SVG path before submission
    const sanitizedSignature = sanitizeSvgPath(signature);
    if (!isValidSvgPath(sanitizedSignature)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setIsLoading(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));
    onComplete({ mileage, remarks, signature: sanitizedSignature });
    // Don't call handleAnimatedClose here - let the success state show first
  }, [signature, mileage, remarks, onComplete]);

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
        <Animated.View
          style={[
            styles.completionBackdrop,
            { opacity: backdropAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.5] }) },
          ]}
        >
          <Pressable style={styles.completionBackdropPressable} onPress={handleAnimatedClose} />
        </Animated.View>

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

          {/* Close button */}
          <Pressable style={styles.completionCloseButton} onPress={handleAnimatedClose}>
            <X size={24} color={colors.textSecondary} />
          </Pressable>

          {step === "info" ? (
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
                    onChangeText={(text) => setRemarks(sanitizeTextInput(text))}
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
          ) : (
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
                onSave={setSignature}
                onClear={() => setSignature("")}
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

              {/* Swipe to Complete */}
              <View style={styles.swipeActionContainer}>
                <SwipeToAction
                  label={t("lessonDetail.completion.swipeToComplete")}
                  successLabel={t("lessonDetail.completion.completed")}
                  onComplete={handleSwipeComplete}
                  variant="primary"
                  isLoading={isLoading}
                  disabled={!signature}
                />
              </View>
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
    </Modal>
  );
}

// More Options Bottom Sheet
function MoreOptionsSheet({
  visible,
  onClose,
  onReschedule,
  onCancel,
  onContact,
}: {
  visible: boolean;
  onClose: () => void;
  onReschedule: () => void;
  onCancel: () => void;
  onContact: () => void;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const options = [
    {
      icon: CalendarClock,
      label: t("lessonDetail.reschedule"),
      description: t("lessonDetail.rescheduleDescription"),
      onPress: () => {
        onClose();
        setTimeout(onReschedule, 300);
      },
      color: colors.primary,
    },
    {
      icon: MessageCircle,
      label: t("lessonDetail.contact"),
      description: t("lessonDetail.contactDescription"),
      onPress: () => {
        onClose();
        setTimeout(onContact, 300);
      },
      color: colors.info,
    },
    {
      icon: XCircle,
      label: t("lessonDetail.cancel"),
      description: t("lessonDetail.cancelDescription"),
      onPress: () => {
        onClose();
        setTimeout(onCancel, 300);
      },
      color: colors.error,
      danger: true,
    },
  ];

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

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Bottom sheet states
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [showCancelSheet, setShowCancelSheet] = useState(false);
  const [showRescheduleSheet, setShowRescheduleSheet] = useState(false);
  const [showCompletionSheet, setShowCompletionSheet] = useState(false);

  // Animation values
  const headerAnim = useRef(new Animated.Value(0)).current;
  const headerTranslate = useRef(new Animated.Value(20)).current;
  const infoCardAnim = useRef(new Animated.Value(0)).current;
  const routeCardAnim = useRef(new Animated.Value(0)).current;

  // Get lesson data
  const lesson = id ? MOCK_LESSONS[id] : null;

  // Entry animations
  useEffect(() => {
    if (lesson) {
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
  }, [lesson, headerAnim, headerTranslate, infoCardAnim, routeCardAnim]);

  // Handle more button press
  const handleMorePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowMoreOptions(true);
  }, []);

  // Handle contact
  const handleContact = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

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

  // Handle mark complete button press - opens completion sheet
  const handleMarkCompletePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setShowCompletionSheet(true);
  }, []);

  // Handle completion with data
  const handleComplete = useCallback(
    (_data: { mileage: string; remarks: string; signature: string }) => {
      // TODO: API call to complete lesson with _data
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    },
    []
  );

  // Handle view map
  const handleViewMap = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  if (!lesson) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title={t("lessonDetail.title")} />
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>{t("lessonDetail.notFound")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const typeColor = LESSON_TYPE_COLORS[lesson.type] || { bg: colors.primary, text: "#FFFFFF" };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader
        title={t("lessonDetail.title")}
        rightAction={
          <Pressable style={styles.moreButton} onPress={handleMorePress}>
            <MoreHorizontal size={20} color={colors.text} />
          </Pressable>
        }
        includeSafeArea={false}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Student Header */}
        <Animated.View
          style={[
            styles.studentHeader,
            {
              opacity: headerAnim,
              transform: [{ translateY: headerTranslate }],
            },
          ]}
        >
          <Avatar source={lesson.studentImage} name={lesson.studentName} size="xl" />
          <Text style={styles.studentName}>{lesson.studentName}</Text>
          <View style={[styles.lessonTypeBadge, { backgroundColor: typeColor.bg }]}>
            <Text style={[styles.lessonTypeText, { color: typeColor.text }]}>
              {lesson.typeLabel}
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
              <Text style={styles.infoValue}>{lesson.date}</Text>
              <Text style={styles.infoValueSecondary}>{lesson.time}</Text>
            </View>
          </View>

          {/* Duration */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <Clock size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.duration")}</Text>
              <Text style={styles.infoValue}>{lesson.duration}</Text>
            </View>
          </View>

          {/* Pickup Location */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <MapPin size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.pickupLocation")}</Text>
              <Text style={styles.infoValue}>{lesson.pickupLocation}</Text>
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
                {lesson.vehicle}
                {"\n"}
                {t("lessonDetail.licensePlate")}: {lesson.licensePlate}
              </Text>
            </View>
          </View>

          {/* Special Notes */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconContainer}>
              <FileText size={18} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>{t("lessonDetail.specialNotes")}</Text>
              <Text style={styles.infoValueMultiline}>{lesson.notes}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Planned Route Card */}
        <Animated.View style={[styles.routeCard, { opacity: routeCardAnim }]}>
          <Text style={styles.cardTitle}>{t("lessonDetail.plannedRoute")}</Text>

          {/* Map Placeholder */}
          <View style={styles.mapPlaceholder}>
            <ImageIcon size={48} color={colors.textSecondary} />
          </View>

          {/* Route Info */}
          <View style={styles.routeInfo}>
            <View style={styles.routeDistanceBadge}>
              <Text style={styles.routeDistanceText}>
                {t("lessonDetail.distance")}: {lesson.routeDistance}
              </Text>
            </View>
            <Pressable style={styles.viewMapButton} onPress={handleViewMap}>
              <Map size={16} color={colors.primary} />
              <Text style={styles.viewMapText}>{t("lessonDetail.viewMap")}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </ScrollView>

      {/* Bottom Action - Button that opens completion flow */}
      <View style={styles.bottomAction}>
        <Pressable style={styles.completeButton} onPress={handleMarkCompletePress}>
          <CheckCircle size={20} color="#FFFFFF" />
          <Text style={styles.completeButtonText}>{t("lessonDetail.markAsComplete")}</Text>
        </Pressable>
      </View>

      {/* More Options Sheet */}
      <MoreOptionsSheet
        visible={showMoreOptions}
        onClose={() => setShowMoreOptions(false)}
        onReschedule={() => setShowRescheduleSheet(true)}
        onCancel={() => setShowCancelSheet(true)}
        onContact={handleContact}
      />

      {/* Cancel Lesson Sheet */}
      <CancelLessonSheet
        visible={showCancelSheet}
        onClose={() => setShowCancelSheet(false)}
        onConfirm={handleCancelConfirm}
        studentName={lesson.studentName}
      />

      {/* Reschedule Lesson Sheet */}
      <RescheduleLessonSheet
        visible={showRescheduleSheet}
        onClose={() => setShowRescheduleSheet(false)}
        onConfirm={handleRescheduleConfirm}
        currentDate={lesson.date}
        currentTime={lesson.time}
      />

      {/* Lesson Completion Sheet */}
      <LessonCompletionSheet
        visible={showCompletionSheet}
        onClose={() => setShowCompletionSheet(false)}
        onComplete={handleComplete}
        studentName={lesson.studentName}
      />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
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

  // Student Header
  studentHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 12,
  },
  studentName: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  lessonTypeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  lessonTypeText: {
    fontSize: 12,
    fontWeight: "600",
  },

  // Info Card
  infoCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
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
    marginHorizontal: 16,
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
    height: 160,
    backgroundColor: colors.background,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  routeInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  routeDistanceBadge: {
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  routeDistanceText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.text,
  },
  viewMapButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  viewMapText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.primary,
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
    flex: 1,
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
    borderRadius: 12,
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
}));
