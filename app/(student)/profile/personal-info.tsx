/**
 * Personal Info Screen
 * Display and edit personal information in card-based layout matching mockup
 */

import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Pressable,
  Animated,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import * as Haptics from "expo-haptics";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Pencil,
  Check,
  X,
  AlertCircle,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { ScreenContainer, ScreenHeader, IconBackground, Button, Avatar } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { formatAddress } from "@/utils/string";

/**
 * Field Row Skeleton
 */
function FieldRowSkeleton() {
  const styles = useScreenStyles();
  const shimmerAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  return (
    <Animated.View style={[styles.fieldRow, { opacity: shimmerAnim }]}>
      <View style={styles.skeletonIcon} />
      <View style={styles.fieldContent}>
        <View style={styles.skeletonLabel} />
        <View style={styles.skeletonValue} />
      </View>
    </Animated.View>
  );
}

export default function PersonalInfoScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName, isLoading, refetch } = useStudentProfile();

  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  // Animation values for staggered entry
  const avatarAnim = useRef(new Animated.Value(0)).current;
  const cardAnimations = useRef<Animated.Value[]>(
    Array.from({ length: 5 }, () => new Animated.Value(0))
  ).current;

  // Run entrance animations
  useEffect(() => {
    if (!isLoading) {
      // Avatar animation
      Animated.timing(avatarAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }).start();

      // Staggered card animations
      const animations = cardAnimations.map((anim, index) =>
        Animated.timing(anim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          delay: STAGGER_DELAY * (index + 1),
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        })
      );

      Animated.parallel(animations).start();
    }
  }, [isLoading, avatarAnim, cardAnimations]);

  const getAnimStyle = (index: number) => {
    const anim = cardAnimations[index];
    if (!anim) return {};
    return {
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
  };

  // Handle field edit
  const handleEdit = useCallback((field: string, currentValue: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingField(field);
    setEditValue(currentValue);
  }, []);

  const handleSave = useCallback(async () => {
    if (!editingField) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsSaving(true);
    try {
      // TODO: Implement API call to update field
      await new Promise((resolve) => setTimeout(resolve, 1000));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(t("common.success"), "Änderungen gespeichert");
      setEditingField(null);
      refetch();
    } catch {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(t("common.error"), "Fehler beim Speichern");
    } finally {
      setIsSaving(false);
    }
  }, [editingField, refetch, t]);

  const handleCancel = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEditingField(null);
    setEditValue("");
  }, []);

  // Format the address
  const address = formatAddress(profile?.address, profile?.city, profile?.postcode);

  // Format birth date
  const birthDate = profile?.birthday
    ? new Date(profile.birthday).toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "-";

  // Personal info fields configuration
  const personalInfoFields = [
    {
      key: "fullName",
      label: t("student.profile.fullName"),
      value: fullName || "-",
      icon: User,
      iconColor: colors.primary,
      editable: true,
    },
    {
      key: "email",
      label: t("student.profile.emailAddress"),
      value: profile?.email || "-",
      icon: Mail,
      iconColor: colors.warning,
      editable: false, // Email usually not editable
    },
    {
      key: "phone",
      label: t("student.profile.phoneNumber"),
      value: profile?.telephone || "-",
      icon: Phone,
      iconColor: colors.success,
      editable: true,
    },
    {
      key: "address",
      label: t("student.profile.address"),
      value: address,
      icon: MapPin,
      iconColor: colors.info,
      editable: true,
    },
    {
      key: "birthDate",
      label: t("student.profile.birthDate"),
      value: birthDate,
      icon: Calendar,
      iconColor: colors.error,
      editable: false,
    },
  ];

  const isInitialLoading = isLoading && !profile;

  return (
    <ScreenContainer scrollable edges={[]}>
      <ScreenHeader title={t("student.profile.personalInfo")} />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        {/* Profile Avatar Section */}
        <Animated.View
          style={[
            styles.avatarSection,
            {
              opacity: avatarAnim,
              transform: [
                {
                  scale: avatarAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
            },
          ]}
        >
          {isInitialLoading ? (
            <View style={styles.avatarSkeleton} />
          ) : (
            <>
              <Avatar source={profile?.image?.url} name={fullName} size="xl" />
              <Pressable style={styles.editAvatarButton}>
                <Pencil size={14} color={colors.card} />
              </Pressable>
            </>
          )}
          <Text style={styles.avatarName}>{fullName || "-"}</Text>
          <Text style={styles.avatarSubtitle}>
            {profile?.id ? `ID: ${profile.id.slice(-8).toUpperCase()}` : "Fahrschüler"}
          </Text>
        </Animated.View>

        {/* Personal Information Card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Persönliche Daten</Text>

          <View style={styles.infoCard}>
            {isInitialLoading
              ? Array.from({ length: 5 }).map((_, index) => (
                  <View key={index}>
                    <FieldRowSkeleton />
                    {index < 4 && <View style={styles.divider} />}
                  </View>
                ))
              : personalInfoFields.map((field, index) => (
                  <Animated.View key={field.key} style={getAnimStyle(index)}>
                    {editingField === field.key ? (
                      <View style={styles.editFieldRow}>
                        <IconBackground size="small" color={field.iconColor} opacity={15}>
                          <field.icon size={18} color={field.iconColor} />
                        </IconBackground>
                        <View style={styles.editFieldContent}>
                          <Text style={styles.fieldLabel}>{field.label}</Text>
                          <TextInput
                            style={styles.editInput}
                            value={editValue}
                            onChangeText={setEditValue}
                            autoFocus
                            selectTextOnFocus
                          />
                        </View>
                        <View style={styles.editActions}>
                          <Pressable
                            style={[styles.editActionButton, styles.saveButton]}
                            onPress={handleSave}
                            disabled={isSaving}
                          >
                            <Check size={16} color={colors.card} />
                          </Pressable>
                          <Pressable
                            style={[styles.editActionButton, styles.cancelButton]}
                            onPress={handleCancel}
                            disabled={isSaving}
                          >
                            <X size={16} color={colors.error} />
                          </Pressable>
                        </View>
                      </View>
                    ) : (
                      <Pressable
                        style={styles.fieldRow}
                        onPress={
                          field.editable ? () => handleEdit(field.key, field.value) : undefined
                        }
                        disabled={!field.editable}
                      >
                        <IconBackground size="small" color={field.iconColor} opacity={15}>
                          <field.icon size={18} color={field.iconColor} />
                        </IconBackground>
                        <View style={styles.fieldContent}>
                          <Text style={styles.fieldLabel}>{field.label}</Text>
                          <Text style={styles.fieldValue}>{field.value}</Text>
                        </View>
                        {field.editable && <Pencil size={16} color={colors.textSecondary} />}
                      </Pressable>
                    )}
                    {index < personalInfoFields.length - 1 && <View style={styles.divider} />}
                  </Animated.View>
                ))}
          </View>
        </View>

        {/* Emergency Contact Card */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notfallkontakt</Text>

          <View style={styles.infoCard}>
            {isInitialLoading ? (
              <>
                <FieldRowSkeleton />
                <View style={styles.divider} />
                <FieldRowSkeleton />
              </>
            ) : (
              <>
                <View style={styles.fieldRow}>
                  <IconBackground size="small" color={colors.error} opacity={15}>
                    <AlertCircle size={18} color={colors.error} />
                  </IconBackground>
                  <View style={styles.fieldContent}>
                    <Text style={styles.fieldLabel}>Kontaktperson</Text>
                    <Text style={styles.fieldValue}>Nicht angegeben</Text>
                  </View>
                  <Pencil size={16} color={colors.textSecondary} />
                </View>
                <View style={styles.divider} />
                <View style={styles.fieldRow}>
                  <IconBackground size="small" color={colors.error} opacity={15}>
                    <Phone size={18} color={colors.error} />
                  </IconBackground>
                  <View style={styles.fieldContent}>
                    <Text style={styles.fieldLabel}>Telefonnummer</Text>
                    <Text style={styles.fieldValue}>Nicht angegeben</Text>
                  </View>
                  <Pencil size={16} color={colors.textSecondary} />
                </View>
              </>
            )}
          </View>
        </View>

        {/* Save All Changes Button */}
        <View style={styles.footer}>
          <Button
            title={t("student.profile.saveChanges")}
            onPress={() => Alert.alert("Speichern", "Alle Änderungen werden gespeichert")}
            fullWidth
          />
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  avatarSection: {
    alignItems: "center" as const,
    marginBottom: 32,
  },
  avatarSkeleton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.border,
  },
  editAvatarButton: {
    position: "absolute" as const,
    bottom: 44,
    right: "35%" as const,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 2,
    borderColor: colors.card,
  },
  avatarName: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: colors.text,
    marginTop: 16,
  },
  avatarSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600" as const,
    color: colors.text,
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    overflow: "hidden" as const,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  fieldRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  editFieldRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
  },
  fieldContent: {
    flex: 1,
    marginLeft: 12,
  },
  editFieldContent: {
    flex: 1,
    marginLeft: 12,
  },
  fieldLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  fieldValue: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
  },
  editInput: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: colors.text,
    borderBottomWidth: 1,
    borderBottomColor: colors.primary,
    paddingVertical: 4,
  },
  editActions: {
    flexDirection: "row" as const,
    gap: 8,
  },
  editActionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  saveButton: {
    backgroundColor: colors.success,
  },
  cancelButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 56,
  },
  footer: {
    marginTop: 8,
    marginBottom: 32,
  },
  // Skeleton styles
  skeletonIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.border,
  },
  skeletonLabel: {
    width: 80,
    height: 12,
    borderRadius: 4,
    backgroundColor: colors.border,
    marginBottom: 6,
  },
  skeletonValue: {
    width: 140,
    height: 15,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
}));
