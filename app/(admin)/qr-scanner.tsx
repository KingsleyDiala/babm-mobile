/**
 * QR Scanner Screen
 * Scans QR codes for document signing sessions
 * Format: babm://admin/sign-documents?token=xyz
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { View, Text, StyleSheet, Linking, Pressable } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { X } from "lucide-react-native";

import { createThemedStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import { Button, BlurredHeaderScreen } from "@/components/ui";
import { useFeedback } from "@/hooks/useFeedback";
import { logger } from "@/utils/logger";
import { useDeviceType } from "@/utils/responsive";

export default function QRScannerScreen() {
  const { t } = useTranslation();
  const { isTablet } = useDeviceType();
  const styles = useScannerStyles(isTablet);

  const { showInfo, FeedbackModalComponent } = useFeedback();

  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  // Ref to prevent multiple rapid scans (camera can fire before state update)
  const isProcessingRef = useRef(false);
  // Ref to track if an alert is currently showing
  const isAlertShowingRef = useRef(false);
  // Ref to track if navigation has been triggered
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    // Request camera permission on mount
    if (permission && !permission.granted) {
      requestPermission();
    }
  }, [permission, requestPermission]);

  // Reset scanning state when screen comes back into focus
  useFocusEffect(
    useCallback(() => {
      // Reset all scanning flags when screen focuses
      setScanned(false);
      isProcessingRef.current = false;
      isAlertShowingRef.current = false;
      hasNavigatedRef.current = false;

      return () => {
        // Cleanup when leaving screen
        isProcessingRef.current = false;
        isAlertShowingRef.current = false;
      };
    }, [])
  );

  // Helper to show alert only once
  const showSingleAlert = useCallback(
    (title: string, message: string, onDismiss?: () => void) => {
      if (isAlertShowingRef.current) return;
      isAlertShowingRef.current = true;

      showInfo({
        title,
        message,
        onDismiss: () => {
          isAlertShowingRef.current = false;
          isProcessingRef.current = false;
          setScanned(false);
          onDismiss?.();
        },
      });
    },
    [showInfo]
  );

  const handleBarCodeScanned = useCallback(
    ({ data }: { data: string }) => {
      // Triple-check with refs to prevent rapid multiple scans and double navigation
      if (isProcessingRef.current || hasNavigatedRef.current) return;

      isProcessingRef.current = true;
      setScanned(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      try {
        // Parse QR code URL
        // Expected format: babm://admin/sign-documents?token=xyz
        logger.info("QR code scanned", { context: { rawData: data } });

        const url = new URL(data);

        logger.info("URL parsed", {
          context: {
            protocol: url.protocol,
            host: url.host,
            hostname: url.hostname,
            pathname: url.pathname,
            search: url.search,
            href: url.href,
          },
        });

        // Validate URL components
        // Note: URL constructor parses custom protocols differently:
        // - protocol = "babm:"
        // - host = "admin" (the part after ://)
        // - pathname = "/sign-documents"
        const isValidProtocol = url.protocol === "babm:";
        const isValidHost = url.host === "admin" || url.hostname === "admin";
        const isValidPath =
          url.pathname === "/sign-documents" || url.pathname === "//admin/sign-documents";

        if (!isValidProtocol || !isValidHost || !isValidPath) {
          logger.security("Invalid QR code format", {
            data,
            protocol: url.protocol,
            host: url.host,
            hostname: url.hostname,
            pathname: url.pathname,
            isValidProtocol,
            isValidHost,
            isValidPath,
          });
          showSingleAlert(t("admin.scanner.invalidQR"), t("admin.scanner.invalidQRMessage"));
          return;
        }

        const token = url.searchParams.get("token");
        if (!token) {
          logger.security("QR code missing token", { data });
          showSingleAlert(t("admin.scanner.invalidQR"), t("admin.scanner.missingToken"));
          return;
        }

        // Mark as navigated to prevent any further processing
        hasNavigatedRef.current = true;

        // Navigate to document signing flow
        router.push(`/(admin)/sign-documents/${token}`);
      } catch (error) {
        logger.error("QR code parsing error", { error, data });
        showSingleAlert(t("admin.scanner.scanError"), t("admin.scanner.scanErrorMessage"));
      }
    },
    [showSingleAlert, t]
  );

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleOpenSettings = async () => {
    await Linking.openSettings();
  };

  if (!permission) {
    return (
      <BlurredHeaderScreen title={t("admin.scanner.title")} onBack={handleClose} scrollable={false}>
        <View style={styles.centerContent}>
          <Text style={styles.permissionText}>{t("admin.scanner.loading")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  if (!permission.granted) {
    return (
      <BlurredHeaderScreen title={t("admin.scanner.title")} onBack={handleClose} scrollable={false}>
        <View style={styles.centerContent}>
          <Text style={styles.permissionTitle}>{t("admin.scanner.permissionTitle")}</Text>
          <Text style={styles.permissionText}>{t("admin.scanner.permissionMessage")}</Text>
          <Button
            title={t("admin.scanner.grantPermission")}
            onPress={handleOpenSettings}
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
            style={({ pressed }) => [styles.closeButton, pressed && styles.closeButtonPressed]}
            accessibilityRole="button"
            accessibilityLabel={t("common.close")}
          >
            <X size={isTablet ? 28 : 24} color="#FFFFFF" />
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
          <Text style={styles.instructionsText}>{t("admin.scanner.instructions")}</Text>
        </View>
      </SafeAreaView>
      <FeedbackModalComponent />
    </View>
  );
}

const useScannerStyles = (isTablet: boolean) =>
  createThemedStyles((colors) => ({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    centerContent: {
      flex: 1,
      justifyContent: "center" as const,
      alignItems: "center" as const,
      paddingHorizontal: isTablet ? 60 : 40,
    },
    permissionTitle: {
      fontSize: isTablet ? 28 : 20,
      fontWeight: "700" as const,
      color: colors.text,
      marginBottom: isTablet ? 16 : 12,
      textAlign: "center" as const,
    },
    permissionText: {
      fontSize: isTablet ? 18 : 15,
      color: colors.textSecondary,
      textAlign: "center" as const,
      marginBottom: isTablet ? 32 : 24,
      lineHeight: isTablet ? 26 : 22,
    },
    permissionButton: {
      marginTop: isTablet ? 12 : 8,
      minHeight: isTablet ? 60 : undefined,
    },
    overlay: {
      flex: 1,
      backgroundColor: "transparent",
    },
    header: {
      paddingHorizontal: isTablet ? 32 : 20,
      paddingTop: isTablet ? 24 : 16,
    },
    closeButton: {
      backgroundColor: "rgba(0, 0, 0, 0.5)",
      borderRadius: isTablet ? 28 : 20,
      width: isTablet ? 56 : 40,
      height: isTablet ? 56 : 40,
      alignItems: "center" as const,
      justifyContent: "center" as const,
    },
    closeButtonPressed: {
      opacity: 0.7,
    },
    scanFrame: {
      flex: 1,
      justifyContent: "center" as const,
      alignItems: "center" as const,
    },
    scanFrameOverlay: {
      width: isTablet ? 400 : 280,
      height: isTablet ? 400 : 280,
      position: "relative" as const,
    },
    corner: {
      position: "absolute" as const,
      width: isTablet ? 60 : 40,
      height: isTablet ? 60 : 40,
      borderColor: "#FFFFFF",
      borderWidth: isTablet ? 6 : 4,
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
      paddingHorizontal: isTablet ? 60 : 40,
      paddingBottom: isTablet ? 80 : 60,
      alignItems: "center" as const,
    },
    instructionsText: {
      fontSize: isTablet ? 20 : 16,
      color: "#FFFFFF",
      textAlign: "center" as const,
      backgroundColor: "rgba(0, 0, 0, 0.6)",
      paddingHorizontal: isTablet ? 32 : 20,
      paddingVertical: isTablet ? 16 : 12,
      borderRadius: isTablet ? 16 : 12,
    },
  }))();
