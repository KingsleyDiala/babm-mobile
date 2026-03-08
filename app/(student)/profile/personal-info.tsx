/**
 * Personal Info Screen
 * Display of student profile information with profile picture upload
 * Students cannot edit their data - must contact driving school
 * Includes copy-to-clipboard functionality for key fields
 */

import { useRef, useEffect, useMemo, useState, useCallback } from "react";
import { View, Text, Animated, Pressable, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  GraduationCap,
  Users,
  Building2,
  Wallet,
  AlertTriangle,
  Info,
  CreditCard,
  Hash,
  Globe,
  MapPinned,
  Copy,
  Check,
  Camera,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useStudentProfile } from "@/hooks/useStudentProfile";
import { useAuth } from "@/hooks/useAuth";
import { updateStudentProfileImage, tokenManager } from "@/api";
import { useFeedback } from "@/hooks/useFeedback";
import { BlurredHeaderScreen, IconBackground, Button, Avatar } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import { formatAddress } from "@/utils/string";
import { getDateLocale } from "@/utils/date";
import { format } from "date-fns";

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

/**
 * Section Header Component
 */
function SectionHeader({ title }: { title: string }) {
  const styles = useScreenStyles();
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

/**
 * Info Field Row Component (read-only, optionally copyable)
 */
interface InfoFieldProps {
  icon: React.ComponentType<{ size: number; color: string }>;
  iconColor: string;
  label: string;
  value: string;
  copyable?: boolean;
  onCopy?: (value: string) => void;
  isCopied?: boolean;
}

function InfoField({
  icon: Icon,
  iconColor,
  label,
  value,
  copyable = false,
  onCopy,
  isCopied = false,
}: InfoFieldProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = useCallback(() => {
    if (!copyable || !onCopy || value === "-") return;

    // Scale animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.98,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onCopy(value);
  }, [copyable, onCopy, value, scaleAnim]);

  const content = (
    <Animated.View style={[styles.fieldRow, copyable && { transform: [{ scale: scaleAnim }] }]}>
      <IconBackground size="small" color={iconColor} opacity={15}>
        <Icon size={18} color={iconColor} />
      </IconBackground>
      <View style={styles.fieldContent}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <Text style={styles.fieldValue}>{value}</Text>
      </View>
      {copyable && value !== "-" && (
        <View style={styles.copyIcon}>
          {isCopied ? (
            <Check size={16} color={colors.success} />
          ) : (
            <Copy size={16} color={colors.textSecondary} />
          )}
        </View>
      )}
    </Animated.View>
  );

  if (copyable && value !== "-") {
    return (
      <Pressable onPress={handlePress} style={styles.copyableRow}>
        {content}
      </Pressable>
    );
  }

  return content;
}

/**
 * Copyable Student ID Component
 */
interface CopyableIdProps {
  studentId: string | undefined;
  onCopy: (value: string) => void;
  isCopied: boolean;
}

function CopyableStudentId({ studentId, onCopy, isCopied }: CopyableIdProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = useCallback(() => {
    if (!studentId) return;

    // Scale animation
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onCopy(studentId);
  }, [studentId, onCopy, scaleAnim]);

  if (!studentId) {
    return <Text style={styles.avatarSubtitle}>-</Text>;
  }

  return (
    <Pressable onPress={handlePress}>
      <Animated.View style={[styles.idContainer, { transform: [{ scale: scaleAnim }] }]}>
        <Text style={styles.avatarSubtitle}>ID: {studentId}</Text>
        {isCopied ? (
          <Check size={14} color={colors.success} />
        ) : (
          <Copy size={14} color={colors.textSecondary} />
        )}
      </Animated.View>
    </Pressable>
  );
}

export default function PersonalInfoScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName, isLoading, refetch } = useStudentProfile();
  const { user, setUser } = useAuth();

  // Feedback hook
  const { showError, showWarning, FeedbackModalComponent } = useFeedback();

  // Image upload state
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Handle image picker and upload
  const handlePickImage = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!profile?.id) return;

    // Request permissions
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      showWarning({
        title: t("common.permissionRequired"),
        message: t("student.profile.galleryPermissionMessage"),
      });
      return;
    }

    // Launch image picker with cropping (aspect ratio 1:1 for square profile image)
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];

    // Check file size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (asset.fileSize && asset.fileSize > MAX_SIZE) {
      showError({
        title: t("common.error"),
        message: t("student.profile.imageTooLarge"),
      });
      return;
    }

    // Prepare file data
    const fileName = asset.uri.split("/").pop() || "profile.jpg";
    const fileType = asset.mimeType || "image/jpeg";

    try {
      setIsUploadingImage(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      const updatedStudent = await updateStudentProfileImage(profile.id, {
        uri: asset.uri,
        name: fileName,
        type: fileType,
      });

      // Update auth atom so all screens (home, lessons, theory, progress) show the new image immediately
      const newImageUrl = updatedStudent?.image?.url;
      if (user && newImageUrl) {
        const updatedUser = { ...user, profileImage: newImageUrl };
        setUser(updatedUser);
        // Persist to secure storage so the image survives app restart
        tokenManager.setUserData({
          id: updatedUser.id,
          entityId: updatedUser.entityId,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          role: updatedUser.role,
          userType: updatedUser.userType,
          profileImage: newImageUrl,
          onboardingCompletedAt: updatedUser.onboardingCompletedAt,
        });
      }

      // Refresh profile data to show new image
      await refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Image upload failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("student.profile.imageUploadFailed"),
      });
    } finally {
      setIsUploadingImage(false);
    }
  }, [profile?.id, t, refetch, showWarning, showError, user, setUser]);

  // Track which field was copied (reset after timeout)
  const [copiedField, setCopiedField] = useState<string | null>(null);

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

  // Copy to clipboard handler
  const handleCopy = useCallback(async (fieldKey: string, value: string) => {
    await Clipboard.setStringAsync(value);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedField(fieldKey);

    // Reset after 2 seconds
    setTimeout(() => {
      setCopiedField(null);
    }, 2000);
  }, []);

  // Format the address
  const address = formatAddress(profile?.address, profile?.city, profile?.postcode);

  // Format dates
  const dateLocale = getDateLocale();
  const birthDate = profile?.birthday
    ? format(new Date(profile.birthday), "d. MMMM yyyy", { locale: dateLocale })
    : "-";

  const registrationDate = profile?.registered_at
    ? format(new Date(profile.registered_at), "d. MMMM yyyy", { locale: dateLocale })
    : "-";

  // Get status translation
  const getStatusLabel = (status: string | undefined) => {
    switch (status) {
      case "Aktiv":
        return t("student.profile.statusActive");
      case "Inaktiv":
        return t("student.profile.statusInactive");
      case "Archiviert":
        return t("student.profile.statusArchived");
      default:
        return status || "-";
    }
  };

  // Format currency
  const formatCurrency = (amount: number | undefined) => {
    if (amount === undefined || amount === null) return "€0.00";
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency: "EUR",
    }).format(amount);
  };

  // Get enrolled classes names
  const enrolledClasses = useMemo(() => {
    if (!profile?.classes || profile.classes.length === 0) {
      return t("student.profile.noClassesEnrolled");
    }
    return profile.classes.map((c) => c.name).join(", ");
  }, [profile?.classes, t]);

  // Get instructor names
  const instructorNames = useMemo(() => {
    if (!profile?.driving_instructors || profile.driving_instructors.length === 0) {
      return t("student.profile.noInstructorsAssigned");
    }
    return profile.driving_instructors.map((i) => `${i.first_name} ${i.last_name}`).join(", ");
  }, [profile?.driving_instructors, t]);

  // Navigate to help screen
  const handleContactDrivingSchool = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/(student)/help");
  }, []);

  const isInitialLoading = isLoading && !profile;

  return (
    <BlurredHeaderScreen title={t("student.profile.personalInfo")} onBack={() => router.back()}>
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
          <View style={styles.avatarContainer}>
            <Avatar source={profile?.image?.url} name={fullName} size="xl" />
            <Pressable
              style={[styles.cameraButton, isUploadingImage && styles.cameraButtonDisabled]}
              onPress={handlePickImage}
              disabled={isUploadingImage}
            >
              {isUploadingImage ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Camera size={14} color="#FFFFFF" />
              )}
            </Pressable>
          </View>
        )}
        <Text style={styles.avatarName}>{fullName || "-"}</Text>
        <CopyableStudentId
          studentId={profile?.id}
          onCopy={(value) => handleCopy("studentId", value)}
          isCopied={copiedField === "studentId"}
        />
      </Animated.View>

      {/* Admin Notice Banner */}
      <Animated.View style={[styles.noticeBanner, getAnimStyle(0)]}>
        <Info size={18} color={colors.info} />
        <Text style={styles.noticeText}>{t("student.profile.adminOnlyNotice")}</Text>
      </Animated.View>

      {/* Personal Information Card */}
      <Animated.View style={getAnimStyle(1)}>
        <SectionHeader title={t("student.profile.personalInfo")} />
        <View style={styles.infoCard}>
          {isInitialLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <View key={index}>
                <FieldRowSkeleton />
                {index < 5 && <View style={styles.divider} />}
              </View>
            ))
          ) : (
            <>
              <InfoField
                icon={User}
                iconColor={colors.primary}
                label={t("student.profile.fullName")}
                value={fullName || "-"}
                copyable
                onCopy={(value) => handleCopy("fullName", value)}
                isCopied={copiedField === "fullName"}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Mail}
                iconColor={colors.warning}
                label={t("student.profile.emailAddress")}
                value={profile?.email || "-"}
                copyable
                onCopy={(value) => handleCopy("email", value)}
                isCopied={copiedField === "email"}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Phone}
                iconColor={colors.success}
                label={t("student.profile.phoneNumber")}
                value={profile?.telephone || "-"}
                copyable
                onCopy={(value) => handleCopy("phone", value)}
                isCopied={copiedField === "phone"}
              />
              <View style={styles.divider} />
              <InfoField
                icon={MapPin}
                iconColor={colors.info}
                label={t("student.profile.address")}
                value={address}
                copyable
                onCopy={(value) => handleCopy("address", value)}
                isCopied={copiedField === "address"}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Calendar}
                iconColor={colors.error}
                label={t("student.profile.birthDate")}
                value={birthDate}
              />
              {profile?.place_of_birth && (
                <>
                  <View style={styles.divider} />
                  <InfoField
                    icon={MapPinned}
                    iconColor={colors.textSecondary}
                    label={t("student.profile.placeOfBirth")}
                    value={profile.place_of_birth}
                  />
                </>
              )}
              {profile?.citizenship && (
                <>
                  <View style={styles.divider} />
                  <InfoField
                    icon={Globe}
                    iconColor={colors.textSecondary}
                    label={t("student.profile.citizenship")}
                    value={profile.citizenship}
                  />
                </>
              )}
            </>
          )}
        </View>
      </Animated.View>

      {/* Training Status Card */}
      <Animated.View style={getAnimStyle(2)}>
        <SectionHeader title={t("student.profile.trainingStatus")} />
        <View style={styles.infoCard}>
          {isInitialLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <View key={index}>
                <FieldRowSkeleton />
                {index < 3 && <View style={styles.divider} />}
              </View>
            ))
          ) : (
            <>
              <InfoField
                icon={GraduationCap}
                iconColor={colors.primary}
                label={t("student.profile.enrolledClasses")}
                value={enrolledClasses}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Users}
                iconColor={colors.success}
                label={t("student.profile.assignedInstructors")}
                value={instructorNames}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Building2}
                iconColor={colors.info}
                label={t("student.profile.branch")}
                value={profile?.branch?.name || t("student.profile.noBranchAssigned")}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Calendar}
                iconColor={colors.warning}
                label={t("student.profile.registrationDate")}
                value={registrationDate}
              />
              <View style={styles.divider} />
              <InfoField
                icon={Hash}
                iconColor={colors.textSecondary}
                label={t("student.profile.accountStatus")}
                value={getStatusLabel(profile?.status)}
              />
            </>
          )}
        </View>
      </Animated.View>

      {/* Account Balance Card */}
      <Animated.View style={getAnimStyle(3)}>
        <SectionHeader title={t("student.profile.accountBalance")} />
        <View style={styles.infoCard}>
          {isInitialLoading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <View key={index}>
                <FieldRowSkeleton />
                {index < 2 && <View style={styles.divider} />}
              </View>
            ))
          ) : (
            <>
              <InfoField
                icon={Wallet}
                iconColor={colors.success}
                label={t("student.profile.currentBalance")}
                value={formatCurrency(profile?.balance)}
              />
              <View style={styles.divider} />
              <InfoField
                icon={CreditCard}
                iconColor={colors.primary}
                label={t("student.profile.totalAmount")}
                value={formatCurrency(profile?.paid)}
              />
              <View style={styles.divider} />
              <InfoField
                icon={CreditCard}
                iconColor={profile?.to_pay && profile.to_pay > 0 ? colors.error : colors.success}
                label={t("student.profile.amountToPay")}
                value={formatCurrency(profile?.to_pay)}
              />
              {profile?.booking_restricted && (
                <>
                  <View style={styles.divider} />
                  <View style={styles.fieldRow}>
                    <IconBackground size="small" color={colors.error} opacity={15}>
                      <AlertTriangle size={18} color={colors.error} />
                    </IconBackground>
                    <View style={styles.fieldContent}>
                      <Text style={styles.fieldLabel}>
                        {t("student.profile.bookingRestricted")}
                      </Text>
                      <Text style={[styles.fieldValue, { color: colors.error }]}>
                        {profile.restriction_reason || t("student.profile.noRestriction")}
                      </Text>
                    </View>
                  </View>
                </>
              )}
            </>
          )}
        </View>
      </Animated.View>

      {/* Contact Driving School Button */}
      <Animated.View style={[styles.footer, getAnimStyle(4)]}>
        <Button
          title={t("student.profile.contactDrivingSchool")}
          onPress={handleContactDrivingSchool}
          variant="outline"
          fullWidth
        />
      </Animated.View>

      <FeedbackModalComponent />
    </BlurredHeaderScreen>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  avatarSection: {
    alignItems: "center" as const,
    marginBottom: 24,
  },
  avatarContainer: {
    position: "relative" as const,
  },
  cameraButton: {
    position: "absolute" as const,
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 2,
    borderColor: colors.background,
  },
  cameraButtonDisabled: {
    opacity: 0.7,
  },
  avatarSkeleton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.border,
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
  },
  idContainer: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  noticeBanner: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.info + "15",
    borderRadius: 12,
    padding: 14,
    marginBottom: 24,
    gap: 12,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    color: colors.info,
    lineHeight: 18,
  },
  sectionHeader: {
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: colors.textSecondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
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
    marginBottom: 24,
  },
  fieldRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  copyableRow: {
    // No additional styles needed, just wraps for pressable
  },
  fieldContent: {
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
  copyIcon: {
    marginLeft: 8,
    padding: 4,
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
