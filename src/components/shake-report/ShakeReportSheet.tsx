/**
 * ShakeReportSheet Component
 * Bottom sheet that appears when user shakes their device
 * Provides quick access to report an issue
 */

import { useCallback, useRef, useEffect } from "react";
import { View, Text, Pressable, Animated } from "react-native";
import { useRouter, usePathname, Href } from "expo-router";
import * as Haptics from "expo-haptics";
import { Bug, Camera, MessageSquare, AlertTriangle, Smartphone } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";

import { BottomSheet } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useTranslation } from "@/i18n";
import { getDeviceInfo, logger } from "@/utils";

export interface ShakeReportSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** Close the sheet */
  onClose: () => void;
}

/**
 * Options shown in the shake report sheet
 */
interface ReportOption {
  id: string;
  icon: typeof Bug;
  labelKey: string;
  descriptionKey: string;
  color: string;
  action: "report" | "screenshot_report" | "quick_feedback";
}

const REPORT_OPTIONS: ReportOption[] = [
  {
    id: "report",
    icon: Bug,
    labelKey: "shakeReport.options.reportIssue",
    descriptionKey: "shakeReport.options.reportIssueDesc",
    color: "#ef4444",
    action: "report",
  },
  {
    id: "screenshot",
    icon: Camera,
    labelKey: "shakeReport.options.screenshotReport",
    descriptionKey: "shakeReport.options.screenshotReportDesc",
    color: "#3b82f6",
    action: "screenshot_report",
  },
  {
    id: "feedback",
    icon: MessageSquare,
    labelKey: "shakeReport.options.quickFeedback",
    descriptionKey: "shakeReport.options.quickFeedbackDesc",
    color: "#8b5cf6",
    action: "quick_feedback",
  },
];

export function ShakeReportSheet({ visible, onClose }: ShakeReportSheetProps) {
  const styles = useSheetStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();

  // Animation for options entrance
  const optionAnims = useRef(REPORT_OPTIONS.map(() => new Animated.Value(0))).current;

  // Animate options on open
  useEffect(() => {
    if (visible) {
      // Reset animations
      optionAnims.forEach((anim) => anim.setValue(0));

      // Stagger entrance animation
      const animations = optionAnims.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: 200,
          delay: index * 80,
          useNativeDriver: true,
        })
      );

      Animated.stagger(80, animations).start();
    }
  }, [visible, optionAnims]);

  // Get device info for display
  const deviceInfo = getDeviceInfo();

  // Determine the correct report route based on current path
  const getReportRoute = useCallback(() => {
    // Check if user is in instructor or student section
    if (pathname.startsWith("/(instructor)")) {
      return "/(instructor)/help-support/report-issue";
    }
    return "/(student)/help/report-issue";
  }, [pathname]);

  // Handle option press
  const handleOptionPress = useCallback(
    async (option: ReportOption) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      switch (option.action) {
        case "report":
          // Close sheet and navigate to report screen
          onClose();
          setTimeout(() => {
            router.push(getReportRoute() as Href);
          }, 300);
          break;

        case "screenshot_report":
          // Take screenshot first, then navigate
          try {
            // Request camera permission
            const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
            if (!cameraPermission.granted) {
              logger.warn("Camera permission denied for shake report screenshot");
              // If no permission, just go to report screen
              onClose();
              setTimeout(() => {
                router.push(getReportRoute() as Href);
              }, 300);
              return;
            }

            onClose();
            const result = await ImagePicker.launchCameraAsync({
              mediaTypes: ["images"],
              quality: 0.8,
              base64: true,
            });

            if (!result.canceled && result.assets[0]?.base64) {
              // Screenshot captured successfully, navigate to report screen
              // Note: Screenshot data could be passed via route params in future enhancement
              router.push(getReportRoute() as Href);
            } else {
              // User cancelled camera, still navigate to report
              router.push(getReportRoute() as Href);
            }
          } catch (error) {
            logger.error("Failed to capture screenshot for shake report", error, {
              context: { action: "screenshot_report" },
            });
            onClose();
            setTimeout(() => {
              router.push(getReportRoute() as Href);
            }, 300);
          }
          break;

        case "quick_feedback":
          // For quick feedback, go to report screen with BUG category pre-selected
          onClose();
          setTimeout(() => {
            router.push(getReportRoute() as Href);
          }, 300);
          break;
      }
    },
    [onClose, router, getReportRoute]
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title={t("shakeReport.title")} showHandle>
      {/* Header with alert icon */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <AlertTriangle size={24} color={colors.warning} />
        </View>
        <Text style={styles.headerText}>{t("shakeReport.subtitle")}</Text>
      </View>

      {/* Current screen info */}
      <View style={styles.contextInfo}>
        <Smartphone size={14} color={colors.textSecondary} />
        <Text style={styles.contextText}>
          {deviceInfo.model} • {pathname.split("/").pop() || "Home"}
        </Text>
      </View>

      {/* Report Options */}
      <View style={styles.optionsContainer}>
        {REPORT_OPTIONS.map((option, index) => {
          const IconComponent = option.icon;
          const anim = optionAnims[index];
          if (!anim) return null;
          const animatedStyle = {
            opacity: anim,
            transform: [
              {
                translateY: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [20, 0],
                }),
              },
            ],
          };

          return (
            <Animated.View key={option.id} style={animatedStyle}>
              <Pressable
                style={({ pressed }) => [styles.optionCard, pressed && styles.optionCardPressed]}
                onPress={() => handleOptionPress(option)}
              >
                <View style={[styles.optionIcon, { backgroundColor: option.color + "15" }]}>
                  <IconComponent size={22} color={option.color} />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionLabel}>{t(option.labelKey)}</Text>
                  <Text style={styles.optionDescription}>{t(option.descriptionKey)}</Text>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      {/* Dismiss hint */}
      <Text style={styles.dismissHint}>{t("shakeReport.dismissHint")}</Text>
    </BottomSheet>
  );
}

// ============================================
// STYLES
// ============================================

const useSheetStyles = createThemedStyles((colors) => ({
  header: {
    alignItems: "center",
    marginBottom: spacing[4],
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.warning + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[3],
  },
  headerText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  contextInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    marginBottom: spacing[4],
  },
  contextText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  optionsContainer: {
    gap: spacing[3],
  },
  optionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    gap: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionCardPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  optionContent: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  dismissHint: {
    fontSize: 12,
    color: colors.textTertiary,
    textAlign: "center",
    marginTop: spacing[4],
  },
}));

export default ShakeReportSheet;
