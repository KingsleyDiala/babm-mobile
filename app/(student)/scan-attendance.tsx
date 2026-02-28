/**
 * Student Attendance QR Scanner Screen
 * Scans instructor's QR code to self-sign attendance
 * Format: babm://attendance?lessonId=xxx&token=yyy
 *
 * Flow: Scan QR -> Open signature pad -> Submit self-sign -> Success
 */

import { useState, useRef, useCallback } from "react";
import { View, Text, StyleSheet, Linking, Pressable, Animated } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { X, CheckCircle } from "lucide-react-native";

import { useQueryClient } from "@tanstack/react-query";

import { createThemedStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { BlurredHeaderScreen, SignatureCapture, Button } from "@/components/ui";
import { useStudentSelfSign } from "@/hooks/useStudentSelfSign";
import { useFeedback } from "@/hooks/useFeedback";
import { getErrorMessage, isApiError } from "@/api/client";
import { logger } from "@/utils/logger";
import type { StudentTheoryLesson } from "@/types/booking";

export default function ScanAttendanceScreen() {
  const { t } = useTranslation();
  const styles = useScannerStyles();

  // Check for deep link params (lessonId & token passed from root attendance redirect)
  const params = useLocalSearchParams<{ lessonId?: string; token?: string }>();

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [showSignature, setShowSignature] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [scannedData, setScannedData] = useState<{ lessonId: string; token: string } | null>(null);

  // Refs to prevent rapid double-scans
  const isProcessingRef = useRef(false);
  const isAlertShowingRef = useRef(false);
  const hasNavigatedRef = useRef(false);
  const deepLinkHandledRef = useRef(false);

  // Success animation
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const successTitleRef = useRef(t("student.attendance.success"));
  const successMessageRef = useRef(t("student.attendance.successMessage"));

  const queryClient = useQueryClient();
  const { selfSign, isPending, reset } = useStudentSelfSign();
  const { showError, FeedbackModalComponent } = useFeedback();

  // Check query cache to see if a lesson is already signed
  const isLessonAlreadySigned = useCallback(
    (lessonId: string): boolean => {
      // Search all cached theory lesson queries for this lesson
      const queries = queryClient.getQueriesData<{ data: StudentTheoryLesson[] }>({
        queryKey: ["booking", "theory-lessons"],
      });
      for (const [, queryData] of queries) {
        const lesson = queryData?.data?.find((l) => l.id === lessonId);
        if (lesson?.signed_at) return true;
      }
      return false;
    },
    [queryClient]
  );

  // Show success screen and auto-dismiss
  const showSuccessAndDismiss = useCallback(
    (title: string, message: string) => {
      setShowSignature(false);
      setShowSuccess(true);

      // Store custom success text via refs so the success screen can display them
      successTitleRef.current = title;
      successMessageRef.current = message;

      Animated.parallel([
        Animated.spring(successScale, {
          toValue: 1,
          friction: 5,
          tension: 80,
          useNativeDriver: true,
        }),
        Animated.timing(successOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

      setTimeout(() => {
        router.back();
      }, 2000);
    },
    [successScale, successOpacity]
  );

  // Handle deep link params — skip scanning and go straight to signature (or success if already signed)
  useFocusEffect(
    useCallback(() => {
      if (params.lessonId && params.token && !deepLinkHandledRef.current) {
        deepLinkHandledRef.current = true;
        hasNavigatedRef.current = true;

        if (isLessonAlreadySigned(params.lessonId)) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          showSuccessAndDismiss(
            t("student.attendance.alreadyConfirmed"),
            t("student.attendance.alreadyConfirmedMessage")
          );
        } else {
          setScannedData({ lessonId: params.lessonId, token: params.token });
          setScanned(true);
          setShowSignature(true);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    }, [params.lessonId, params.token, isLessonAlreadySigned, showSuccessAndDismiss, t])
  );

  // Reset scanning state when screen comes back into focus
  useFocusEffect(
    useCallback(() => {
      // Don't reset if we just handled deep link params
      if (deepLinkHandledRef.current) {
        deepLinkHandledRef.current = false;
        return;
      }

      setScanned(false);
      setShowSignature(false);
      setShowSuccess(false);
      setScannedData(null);
      isProcessingRef.current = false;
      isAlertShowingRef.current = false;
      hasNavigatedRef.current = false;
      reset();

      return () => {
        isProcessingRef.current = false;
        isAlertShowingRef.current = false;
      };
    }, [reset])
  );

  const showSingleAlert = useCallback(
    (title: string, message: string) => {
      if (isAlertShowingRef.current) return;
      isAlertShowingRef.current = true;

      showError({
        title,
        message,
        onDismiss: () => {
          isAlertShowingRef.current = false;
          isProcessingRef.current = false;
          setScanned(false);
        },
      });
    },
    [showError]
  );

  const handleBarCodeScanned = useCallback(
    ({ data }: { data: string }) => {
      if (isProcessingRef.current || hasNavigatedRef.current) return;

      isProcessingRef.current = true;
      setScanned(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      try {
        const url = new URL(data);

        // Validate: babm://attendance?lessonId=xxx&token=yyy
        const isValidProtocol = url.protocol === "babm:";
        const isValidHost = url.host === "attendance" || url.hostname === "attendance";

        if (!isValidProtocol || !isValidHost) {
          logger.security("Invalid attendance QR format", { data });
          showSingleAlert(
            t("student.attendance.invalidQr"),
            t("student.attendance.invalidQrMessage")
          );
          return;
        }

        const lessonId = url.searchParams.get("lessonId");
        const token = url.searchParams.get("token");

        if (!lessonId || !token) {
          logger.security("Attendance QR missing params", { data });
          showSingleAlert(
            t("student.attendance.invalidQr"),
            t("student.attendance.invalidQrMessage")
          );
          return;
        }

        // Valid QR — check if already signed, otherwise open signature pad
        hasNavigatedRef.current = true;

        if (isLessonAlreadySigned(lessonId)) {
          showSuccessAndDismiss(
            t("student.attendance.alreadyConfirmed"),
            t("student.attendance.alreadyConfirmedMessage")
          );
          return;
        }

        setScannedData({ lessonId, token });
        setShowSignature(true);
      } catch (error) {
        logger.error("QR code parsing error", { error, data });
        showSingleAlert(
          t("student.attendance.invalidQr"),
          t("student.attendance.invalidQrMessage")
        );
      }
    },
    [showSingleAlert, isLessonAlreadySigned, showSuccessAndDismiss, t]
  );

  const handleSignConfirm = useCallback(
    async (signatureBase64: string) => {
      if (!scannedData) return;

      try {
        await selfSign(scannedData.lessonId, scannedData.token, signatureBase64);
        showSuccessAndDismiss(
          t("student.attendance.success"),
          t("student.attendance.successMessage")
        );
      } catch (error) {
        // If backend returns 400 (likely "already signed"), check if lesson is
        // actually signed and treat it as success rather than showing an error
        if (isApiError(error) && error.response?.status === 400) {
          // Refetch to get latest state, then check cache
          await queryClient.refetchQueries({ queryKey: ["booking", "theory-lessons"] });
          if (isLessonAlreadySigned(scannedData.lessonId)) {
            showSuccessAndDismiss(
              t("student.attendance.alreadyConfirmed"),
              t("student.attendance.alreadyConfirmedMessage")
            );
            return;
          }
        }

        setShowSignature(false);
        showError({
          title: t("common.error"),
          message: getErrorMessage(error),
          onDismiss: () => {
            // Reset for re-scan
            setScanned(false);
            setScannedData(null);
            isProcessingRef.current = false;
            hasNavigatedRef.current = false;
          },
        });
      }
    },
    [scannedData, selfSign, showSuccessAndDismiss, queryClient, isLessonAlreadySigned, t, showError]
  );

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  // Success screen
  if (showSuccess) {
    return (
      <View style={styles.successContainer}>
        <Animated.View
          style={[
            styles.successContent,
            {
              transform: [{ scale: successScale }],
              opacity: successOpacity,
            },
          ]}
        >
          <View style={styles.successIconCircle}>
            <CheckCircle size={64} color="#2ECC71" />
          </View>
          <Text style={styles.successTitle}>{successTitleRef.current}</Text>
          <Text style={styles.successMessage}>{successMessageRef.current}</Text>
        </Animated.View>
      </View>
    );
  }

  if (!permission) {
    return (
      <BlurredHeaderScreen
        title={t("student.attendance.scanTitle")}
        onBack={handleClose}
        scrollable={false}
      >
        <View style={styles.centerContent}>
          <Text style={styles.permissionText}>{t("student.attendance.loading")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  if (!permission.granted) {
    // If permission can still be requested (not permanently denied), ask the OS directly.
    // If the user already denied it permanently (canAskAgain === false), open Settings.
    const handleGrantPermission = async () => {
      if (permission.canAskAgain) {
        await requestPermission();
      } else {
        Linking.openSettings();
      }
    };

    return (
      <BlurredHeaderScreen
        title={t("student.attendance.scanTitle")}
        onBack={handleClose}
        scrollable={false}
      >
        <View style={styles.centerContent}>
          <Text style={styles.permissionTitle}>{t("student.attendance.permissionTitle")}</Text>
          <Text style={styles.permissionText}>{t("student.attendance.permissionMessage")}</Text>
          <Button
            title={t("student.attendance.grantPermission")}
            onPress={handleGrantPermission}
            style={styles.permissionButton}
          />
        </View>
      </BlurredHeaderScreen>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
      />

      {/* Overlay */}
      <SafeAreaView style={styles.overlay}>
        {/* Close Button */}
        <View style={styles.header}>
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          >
            <X size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Scanning Frame */}
        <View style={styles.scanFrame}>
          <View style={styles.scanFrameOverlay}>
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.instructions}>
          <Text style={styles.instructionsText}>{t("student.attendance.scanInstructions")}</Text>
        </View>
      </SafeAreaView>

      {/* Signature Capture */}
      <SignatureCapture
        visible={showSignature}
        onClose={() => {
          setShowSignature(false);
          setScanned(false);
          setScannedData(null);
          isProcessingRef.current = false;
          hasNavigatedRef.current = false;
        }}
        onConfirm={handleSignConfirm}
        isSubmitting={isPending}
        title={t("student.attendance.signToConfirm")}
        subtitle={t("student.attendance.signatureInfo")}
      />

      <FeedbackModalComponent />
    </View>
  );
}

const useScannerStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  permissionText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  permissionButton: {
    marginTop: 8,
  },
  overlay: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  closeButton: {
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  scanFrame: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scanFrameOverlay: {
    width: 280,
    height: 280,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 40,
    height: 40,
    borderColor: "#FFFFFF",
    borderWidth: 4,
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderTopWidth: 0,
    borderRightWidth: 0,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  instructions: {
    paddingHorizontal: 40,
    paddingBottom: 60,
    alignItems: "center",
  },
  instructionsText: {
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },

  // Success screen
  successContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
  },
  successContent: {
    alignItems: "center",
    gap: 16,
  },
  successIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#2ECC7120",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700" as const,
    color: colors.text,
    textAlign: "center",
  },
  successMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    paddingHorizontal: 40,
    lineHeight: 22,
  },
}));
