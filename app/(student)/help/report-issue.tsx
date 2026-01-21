/**
 * Report Issue Screen (Student)
 * Form to submit bug reports, feature requests, and other issues
 * Automatically collects device info, user context, and recent logs
 */

import { useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import {
  Bug,
  Lightbulb,
  Palette,
  Zap,
  Camera,
  ImageIcon,
  X,
  AlertCircle,
  Send,
  Info,
  Smartphone,
  Plus,
} from "lucide-react-native";

import { useRouter } from "expo-router";
import { useTranslation } from "@/i18n";
import { ScreenContainer, ScreenHeader, IconBackground } from "@/components/ui";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { useIssueReport } from "@/hooks/useIssueReport";
import { useFeedback } from "@/hooks/useFeedback";
import { ANIMATION_DURATION, ANIMATION_EASING } from "@/utils/animations";
import type { IssueCategory, IssuePriority, ScreenshotData } from "@/types/issue-report";

// ============================================
// CATEGORY & PRIORITY DATA
// ============================================

const CATEGORIES: Array<{
  value: IssueCategory;
  labelKey: string;
  icon: typeof Bug;
  color: string;
}> = [
  { value: "BUG", labelKey: "issueReport.categories.BUG", icon: Bug, color: "#ef4444" },
  {
    value: "FEATURE_REQUEST",
    labelKey: "issueReport.categories.FEATURE_REQUEST",
    icon: Lightbulb,
    color: "#8b5cf6",
  },
  { value: "UI_UX", labelKey: "issueReport.categories.UI_UX", icon: Palette, color: "#3b82f6" },
  {
    value: "PERFORMANCE",
    labelKey: "issueReport.categories.PERFORMANCE",
    icon: Zap,
    color: "#f59e0b",
  },
];

const PRIORITIES: Array<{
  value: IssuePriority;
  labelKey: string;
  color: string;
}> = [
  { value: "LOW", labelKey: "issueReport.priorities.LOW", color: "#22c55e" },
  { value: "MEDIUM", labelKey: "issueReport.priorities.MEDIUM", color: "#f59e0b" },
  { value: "HIGH", labelKey: "issueReport.priorities.HIGH", color: "#ef4444" },
];

// ============================================
// MAIN COMPONENT
// ============================================

export default function ReportIssueScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const router = useRouter();

  // Feedback hook
  const { showError, showSuccess, FeedbackModalComponent } = useFeedback();

  // Handle successful submission
  const handleSuccess = useCallback(
    (data: { id: string; jira_ticket_key: string | null }) => {
      const message = data.jira_ticket_key
        ? t("issueReport.success.messageWithTicket", { ticketKey: data.jira_ticket_key })
        : t("issueReport.success.message");

      showSuccess({
        title: t("issueReport.success.title"),
        message,
        onDismiss: () => router.back(),
      });
    },
    [t, showSuccess, router]
  );

  // Handle submission error
  const handleError = useCallback(
    (_error: Error, message: string) => {
      showError({
        title: t("common.error"),
        message,
      });
    },
    [t, showError]
  );

  // Issue report hook
  const {
    formState,
    setTitle,
    setDescription,
    setCategory,
    setPriority,
    addScreenshot,
    removeScreenshot,
    submit,
    isSubmitting,
    errors,
    deviceInfo,
    maxScreenshots,
  } = useIssueReport({
    currentScreen: "ReportIssue",
    onSuccess: handleSuccess,
    onError: handleError,
  });

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  // Animate on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  // Process and add screenshot from ImagePicker result
  const processAndAddScreenshot = useCallback(
    (asset: ImagePicker.ImagePickerAsset) => {
      if (formState.screenshots.length >= maxScreenshots) {
        showError({
          title: t("common.error"),
          message: t("issueReport.error.maxScreenshots", { max: maxScreenshots }),
        });
        return;
      }

      if (!asset.base64) {
        showError({
          title: t("common.error"),
          message: t("issueReport.error.screenshotUploadFailed"),
        });
        return;
      }

      const mimeType = asset.mimeType || "image/jpeg";
      const filename = `issue_screenshot_${Date.now()}.${mimeType.includes("png") ? "png" : "jpg"}`;
      const dataUrl = `data:${mimeType};base64,${asset.base64}`;

      const screenshot: ScreenshotData = {
        base64: dataUrl,
        filename,
        uri: asset.uri,
      };
      addScreenshot(screenshot);
    },
    [t, addScreenshot, formState.screenshots.length, maxScreenshots, showError]
  );

  // Handle camera screenshot
  const handleCameraPress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (formState.screenshots.length >= maxScreenshots) {
      showError({
        title: t("common.error"),
        message: t("issueReport.error.maxScreenshots", { max: maxScreenshots }),
      });
      return;
    }

    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showError({
        title: t("common.error"),
        message: t("compliance.upload.cameraPermissionMessage"),
      });
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: false,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      processAndAddScreenshot(result.assets[0]);
    }
  }, [t, processAndAddScreenshot, formState.screenshots.length, maxScreenshots, showError]);

  // Handle gallery screenshot - allows multiple selection
  const handleGalleryPress = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (formState.screenshots.length >= maxScreenshots) {
      showError({
        title: t("common.error"),
        message: t("issueReport.error.maxScreenshots", { max: maxScreenshots }),
      });
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showError({
        title: t("common.error"),
        message: t("compliance.upload.galleryPermissionMessage"),
      });
      return;
    }

    const remainingSlots = maxScreenshots - formState.screenshots.length;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      allowsEditing: false,
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
      base64: true,
    });

    if (!result.canceled && result.assets.length > 0) {
      for (const asset of result.assets) {
        if (asset.base64) {
          const mimeType = asset.mimeType || "image/jpeg";
          const filename = `issue_screenshot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${mimeType.includes("png") ? "png" : "jpg"}`;
          const dataUrl = `data:${mimeType};base64,${asset.base64}`;

          const screenshot: ScreenshotData = {
            base64: dataUrl,
            filename,
            uri: asset.uri,
          };
          addScreenshot(screenshot);
        }
      }
    }
  }, [t, addScreenshot, formState.screenshots.length, maxScreenshots, showError]);

  // Remove screenshot
  const handleRemoveScreenshot = useCallback(
    (uri: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      removeScreenshot(uri);
    },
    [removeScreenshot]
  );

  // Handle submit
  const handleSubmit = useCallback(() => {
    Keyboard.dismiss();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    submit();
  }, [submit]);

  const canAddMore = formState.screenshots.length < maxScreenshots;

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("issueReport.title")} includeSafeArea={false} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardView}
      >
        <Animated.View
          style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
        >
          {/* Subtitle */}
          <Text style={styles.subtitle}>{t("issueReport.subtitle")}</Text>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("issueReport.categoryLabel")}</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((category) => {
                const IconComponent = category.icon;
                const isSelected = formState.category === category.value;
                return (
                  <Pressable
                    key={category.value}
                    style={[
                      styles.categoryCard,
                      isSelected && [styles.categoryCardSelected, { borderColor: category.color }],
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setCategory(category.value);
                    }}
                  >
                    <IconBackground
                      size="medium"
                      color={isSelected ? category.color : colors.textSecondary}
                      opacity={isSelected ? 20 : 10}
                    >
                      <IconComponent
                        size={20}
                        color={isSelected ? category.color : colors.textSecondary}
                      />
                    </IconBackground>
                    <Text style={[styles.categoryLabel, isSelected && { color: category.color }]}>
                      {t(category.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Title Input */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("issueReport.titleLabel")}</Text>
            <TextInput
              style={styles.titleInput}
              placeholder={t("issueReport.titlePlaceholder")}
              placeholderTextColor={colors.textSecondary}
              value={formState.title}
              onChangeText={setTitle}
              maxLength={100}
              returnKeyType="next"
            />
            <Text style={styles.charCount}>{formState.title.length}/100</Text>
          </View>

          {/* Description Input */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("issueReport.descriptionLabel")}</Text>
            <TextInput
              style={styles.descriptionInput}
              placeholder={t("issueReport.descriptionPlaceholder")}
              placeholderTextColor={colors.textSecondary}
              value={formState.description}
              onChangeText={setDescription}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
          </View>

          {/* Priority Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>{t("issueReport.priorityLabel")}</Text>
            <View style={styles.priorityRow}>
              {PRIORITIES.map((priority) => {
                const isSelected = formState.priority === priority.value;
                return (
                  <Pressable
                    key={priority.value}
                    style={[styles.priorityChip, isSelected && { backgroundColor: priority.color }]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setPriority(priority.value);
                    }}
                  >
                    <Text
                      style={[styles.priorityLabel, isSelected && styles.priorityLabelSelected]}
                    >
                      {t(priority.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Screenshot Section */}
          <View style={styles.section}>
            <View style={styles.screenshotHeader}>
              <Text style={styles.sectionLabel}>{t("issueReport.screenshotLabel")}</Text>
              <Text style={styles.screenshotCount}>
                {formState.screenshots.length}/{maxScreenshots}
              </Text>
            </View>

            {/* Screenshot Previews */}
            {formState.screenshots.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.screenshotList}
                contentContainerStyle={styles.screenshotListContent}
              >
                {formState.screenshots.map((screenshot) => (
                  <View key={screenshot.uri} style={styles.screenshotPreview}>
                    <Image source={{ uri: screenshot.uri }} style={styles.previewImage} />
                    <Pressable
                      style={styles.removeButton}
                      onPress={() => handleRemoveScreenshot(screenshot.uri)}
                    >
                      <X size={14} color="#FFFFFF" />
                    </Pressable>
                  </View>
                ))}
                {canAddMore && (
                  <Pressable style={styles.addMoreButton} onPress={handleGalleryPress}>
                    <Plus size={24} color={colors.primary} />
                  </Pressable>
                )}
              </ScrollView>
            )}

            {/* Add Screenshot Buttons (shown when no screenshots) */}
            {formState.screenshots.length === 0 && (
              <View style={styles.screenshotButtons}>
                <Pressable
                  style={({ pressed }) => [styles.screenshotButton, pressed && styles.pressed]}
                  onPress={handleCameraPress}
                >
                  <Camera size={20} color={colors.primary} />
                  <Text style={styles.screenshotButtonText}>{t("compliance.upload.camera")}</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.screenshotButton, pressed && styles.pressed]}
                  onPress={handleGalleryPress}
                >
                  <ImageIcon size={20} color={colors.primary} />
                  <Text style={styles.screenshotButtonText}>{t("compliance.upload.gallery")}</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Device Info Section */}
          <View style={styles.section}>
            <View style={styles.deviceInfoHeader}>
              <Smartphone size={16} color={colors.textSecondary} />
              <Text style={styles.deviceInfoLabel}>{t("issueReport.deviceInfoLabel")}</Text>
            </View>
            <View style={styles.deviceInfoCard}>
              <Text style={styles.deviceInfoText}>
                {deviceInfo.model} ({deviceInfo.platform.toUpperCase()})
              </Text>
              <Text style={styles.deviceInfoText}>
                {deviceInfo.osName} {deviceInfo.osVersion}
              </Text>
              <Text style={styles.deviceInfoText}>App v{deviceInfo.appVersion}</Text>
            </View>
          </View>

          {/* Error Display */}
          {errors.length > 0 && (
            <View style={styles.errorContainer}>
              <AlertCircle size={18} color={colors.error} />
              <Text style={styles.errorText}>{errors[0]}</Text>
            </View>
          )}

          {/* Submit Button */}
          <Pressable
            style={({ pressed }) => [
              styles.submitButton,
              isSubmitting && styles.submitButtonDisabled,
              pressed && !isSubmitting && styles.submitButtonPressed,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Send size={20} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>{t("issueReport.submit")}</Text>
              </>
            )}
          </Pressable>

          {/* Info Notice */}
          <View style={styles.infoNotice}>
            <Info size={14} color={colors.textSecondary} />
            <Text style={styles.infoText}>{t("student.help.faq.technicalIssues.answer")}</Text>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>

      <FeedbackModalComponent />
    </ScreenContainer>
  );
}

// ============================================
// STYLES
// ============================================

const useScreenStyles = createThemedStyles((colors) => ({
  keyboardView: {
    flex: 1,
  },
  content: {
    paddingTop: 16,
    paddingBottom: 40,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 12,
  },
  // Category Grid
  categoryGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 12,
  },
  categoryCard: {
    width: "47%" as `${number}%`,
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    alignItems: "center" as const,
    borderWidth: 2,
    borderColor: "transparent",
  },
  categoryCardSelected: {
    backgroundColor: colors.background,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: "500" as const,
    color: colors.textSecondary,
    marginTop: 8,
    textAlign: "center" as const,
  },
  // Title Input
  titleInput: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  charCount: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "right" as const,
    marginTop: 4,
  },
  // Description Input
  descriptionInput: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 120,
  },
  // Priority Row
  priorityRow: {
    flexDirection: "row" as const,
    gap: 12,
  },
  priorityChip: {
    flex: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.full,
    backgroundColor: colors.card,
    alignItems: "center" as const,
    borderWidth: 1,
    borderColor: colors.border,
  },
  priorityLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: colors.textSecondary,
  },
  priorityLabelSelected: {
    color: "#FFFFFF",
  },
  // Screenshot Header
  screenshotHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 12,
  },
  screenshotCount: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Screenshot List
  screenshotList: {
    marginHorizontal: -spacing[4],
  },
  screenshotListContent: {
    paddingHorizontal: spacing[4],
    gap: 12,
  },
  // Screenshot Buttons
  screenshotButtons: {
    flexDirection: "row" as const,
    gap: 12,
  },
  screenshotButton: {
    flex: 1,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    gap: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  screenshotButtonText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: colors.text,
  },
  screenshotPreview: {
    position: "relative" as const,
    width: 100,
    height: 100,
    borderRadius: borderRadius.md,
    overflow: "hidden" as const,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  removeButton: {
    position: "absolute" as const,
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  addMoreButton: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: "dashed" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  addMoreButtonDisabled: {
    opacity: 0.5,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  // Device Info
  deviceInfoHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginBottom: 8,
  },
  deviceInfoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  deviceInfoCard: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    gap: 4,
  },
  deviceInfoText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Error
  errorContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.error + "15",
    borderRadius: borderRadius.md,
    padding: spacing[3],
    gap: spacing[2],
    marginBottom: 16,
  },
  errorText: {
    fontSize: 13,
    color: colors.error,
    flex: 1,
  },
  // Submit Button
  submitButton: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    padding: spacing[4],
    gap: spacing[2],
    marginBottom: 16,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonPressed: {
    opacity: 0.9,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#FFFFFF",
  },
  // Info Notice
  infoNotice: {
    flexDirection: "row" as const,
    alignItems: "flex-start" as const,
    gap: spacing[2],
    padding: spacing[3],
    backgroundColor: colors.info + "10",
    borderRadius: borderRadius.md,
  },
  infoText: {
    fontSize: 12,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 18,
  },
  pressed: {
    opacity: 0.7,
  },
}));
