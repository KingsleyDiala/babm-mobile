/**
 * Instructor Booking Settings Screen
 * Configure booking preferences: auto-approve, request expiry, booking window
 */

import { useState, useEffect } from "react";
import { View, Text, ScrollView, Pressable, Switch, ActivityIndicator } from "react-native";
import { ChevronDown, Clock, Calendar, Bell, CheckCircle } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Toast from "react-native-toast-message";

import { useTranslation } from "@/i18n";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import { ScreenHeader } from "@/components/ui";

// Expiry options in hours
const EXPIRY_OPTIONS = [
  { value: 12, label: "12 Stunden" },
  { value: 24, label: "24 Stunden" },
  { value: 48, label: "48 Stunden" },
  { value: 72, label: "3 Tage" },
  { value: 0, label: "Nie (kein Ablauf)" },
];

// Booking window options in days
const BOOKING_WINDOW_OPTIONS = [
  { value: 7, label: "1 Woche" },
  { value: 14, label: "2 Wochen" },
  { value: 21, label: "3 Wochen" },
  { value: 30, label: "1 Monat" },
];

interface BookingSettings {
  auto_approve: boolean;
  request_expiry_hours: number;
  booking_window_days: number;
}

export default function BookingSettingsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [settings, setSettings] = useState<BookingSettings>({
    auto_approve: false,
    request_expiry_hours: 24,
    booking_window_days: 14,
  });
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);
  const [showWindowPicker, setShowWindowPicker] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // TODO: Fetch current settings from API
  useEffect(() => {
    // Mock loading
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 500);
  }, []);

  const handleToggleAutoApprove = (value: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((prev) => ({ ...prev, auto_approve: value }));
    setHasChanges(true);
  };

  const handleExpiryChange = (hours: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((prev) => ({ ...prev, request_expiry_hours: hours }));
    setShowExpiryPicker(false);
    setHasChanges(true);
  };

  const handleWindowChange = (days: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSettings((prev) => ({ ...prev, booking_window_days: days }));
    setShowWindowPicker(false);
    setHasChanges(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // TODO: Call API to save settings
      await new Promise((resolve) => setTimeout(resolve, 1000));

      Toast.show({
        type: "success",
        text1: t("instructor.availability.updateSuccess"),
        position: "bottom",
      });
      setHasChanges(false);
    } catch (error) {
      Toast.show({
        type: "error",
        text1: t("errors.generic"),
        text2: error instanceof Error ? error.message : String(error),
        position: "bottom",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getExpiryLabel = (hours: number) => {
    return EXPIRY_OPTIONS.find((o) => o.value === hours)?.label || `${hours} Stunden`;
  };

  const getWindowLabel = (days: number) => {
    return BOOKING_WINDOW_OPTIONS.find((o) => o.value === days)?.label || `${days} Tage`;
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title={t("instructor.availability.bookingSettings")} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title={t("instructor.availability.bookingSettings")} />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* Auto-approve Toggle */}
        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <View style={[styles.iconContainer, { backgroundColor: colors.successLight + "30" }]}>
                <CheckCircle size={20} color={colors.success} />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Automatisch genehmigen</Text>
                <Text style={styles.settingDescription}>
                  Buchungsanfragen werden automatisch bestätigt, ohne dass Sie sie manuell prüfen
                  müssen.
                </Text>
              </View>
            </View>
            <Switch
              value={settings.auto_approve}
              onValueChange={handleToggleAutoApprove}
              trackColor={{ false: colors.border, true: colors.successLight }}
              thumbColor={settings.auto_approve ? colors.success : colors.textSecondary}
            />
          </View>

          {settings.auto_approve && (
            <View style={[styles.warningBanner, { backgroundColor: colors.warningLight + "20" }]}>
              <Bell size={16} color={colors.warning} />
              <Text style={[styles.warningText, { color: colors.warning }]}>
                Sie erhalten weiterhin Benachrichtigungen über neue Buchungen.
              </Text>
            </View>
          )}
        </View>

        {/* Request Expiry */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("instructor.availability.responseTimeout")}</Text>
          <Text style={styles.cardDescription}>
            Wie lange haben Sie Zeit, um auf eine Buchungsanfrage zu antworten, bevor sie
            automatisch abläuft?
          </Text>

          <Pressable
            style={styles.pickerButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowExpiryPicker(!showExpiryPicker);
              setShowWindowPicker(false);
            }}
          >
            <Clock size={20} color={colors.textSecondary} />
            <Text style={styles.pickerText}>{getExpiryLabel(settings.request_expiry_hours)}</Text>
            <ChevronDown
              size={20}
              color={colors.textSecondary}
              style={{ transform: [{ rotate: showExpiryPicker ? "180deg" : "0deg" }] }}
            />
          </Pressable>

          {showExpiryPicker && (
            <View style={styles.pickerOptions}>
              {EXPIRY_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.pickerOption,
                    settings.request_expiry_hours === option.value && styles.pickerOptionSelected,
                  ]}
                  onPress={() => handleExpiryChange(option.value)}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      settings.request_expiry_hours === option.value &&
                        styles.pickerOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                  {settings.request_expiry_hours === option.value && (
                    <CheckCircle size={18} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Booking Window */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("instructor.availability.bookingWindow")}</Text>
          <Text style={styles.cardDescription}>
            Wie weit im Voraus können Schüler Termine bei Ihnen buchen?
          </Text>

          <Pressable
            style={styles.pickerButton}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setShowWindowPicker(!showWindowPicker);
              setShowExpiryPicker(false);
            }}
          >
            <Calendar size={20} color={colors.textSecondary} />
            <Text style={styles.pickerText}>{getWindowLabel(settings.booking_window_days)}</Text>
            <ChevronDown
              size={20}
              color={colors.textSecondary}
              style={{ transform: [{ rotate: showWindowPicker ? "180deg" : "0deg" }] }}
            />
          </Pressable>

          {showWindowPicker && (
            <View style={styles.pickerOptions}>
              {BOOKING_WINDOW_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  style={[
                    styles.pickerOption,
                    settings.booking_window_days === option.value && styles.pickerOptionSelected,
                  ]}
                  onPress={() => handleWindowChange(option.value)}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      settings.booking_window_days === option.value &&
                        styles.pickerOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                  {settings.booking_window_days === option.value && (
                    <CheckCircle size={18} color={colors.primary} />
                  )}
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.primaryLight + "15" }]}>
          <Text style={[styles.infoTitle, { color: colors.primary }]}>Hinweis</Text>
          <Text style={[styles.infoText, { color: colors.text }]}>
            Diese Einstellungen gelten für alle zukünftigen Buchungsanfragen. Bestehende Anfragen
            sind nicht betroffen.
          </Text>
        </View>
      </ScrollView>

      {/* Save Button */}
      {hasChanges && (
        <View style={styles.footer}>
          <Pressable
            style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>{t("common.save")}</Text>
            )}
          </Pressable>
        </View>
      )}
    </View>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing[4],
    paddingBottom: 100,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[2],
  },
  cardDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: spacing[4],
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  settingInfo: {
    flexDirection: "row",
    flex: 1,
    marginRight: spacing[3],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing[3],
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[1],
  },
  settingDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    marginTop: spacing[4],
    padding: spacing[3],
    borderRadius: borderRadius.md,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: colors.text,
  },
  pickerOptions: {
    marginTop: spacing[3],
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerOptionSelected: {
    backgroundColor: colors.primaryLight + "20",
  },
  pickerOptionText: {
    fontSize: 15,
    color: colors.text,
  },
  pickerOptionTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  infoCard: {
    padding: spacing[4],
    borderRadius: borderRadius.md,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing[2],
  },
  infoText: {
    fontSize: 13,
    lineHeight: 18,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing[4],
    paddingBottom: 34,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing[4],
    borderRadius: borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
}));
