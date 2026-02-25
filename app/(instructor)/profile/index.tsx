/**
 * Instructor Profile Screen
 * Matches the light mode mockup design exactly
 * Features: Profile header with badges, stats, personal info, vehicle, work plan, settings
 */

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useState, useRef, useEffect, useCallback } from "react";
import * as Application from "expo-application";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  ArrowLeft,
  ChevronRight,
  Mail,
  Phone,
  MapPin,
  Camera,
  Calendar,
  LogOut,
  AlertTriangle,
  GraduationCap,
  Cake,
  Building2,
  User,
  Briefcase,
  Copy,
  Check,
} from "lucide-react-native";

import { format, parseISO } from "date-fns";
import { de } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useInstructorProfile } from "@/hooks/useInstructorProfile";
import { formatAddress } from "@/utils/string";
import { updateInstructorProfileImage, getInstructorSuccessRate } from "@/api";
import {
  Avatar,
  BottomSheet,
  Button,
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonBox,
  VehicleCarousel,
} from "@/components/ui";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { createThemedStyles, useStyles } from "@/styles";
import { useFeedback } from "@/hooks/useFeedback";

export default function InstructorProfileScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { logout } = useAuth();
  const { profile, isLoading, isRefetching, refetch, fullName, studentCount } =
    useInstructorProfile();

  // Feedback hook
  const { showError, showWarning, FeedbackModalComponent } = useFeedback();

  // Fetch instructor success rate from API
  const { data: successRateData, refetch: refetchSuccessRate } = useQuery({
    queryKey: ["instructorSuccessRate", profile?.id],
    queryFn: () => getInstructorSuccessRate(profile?.id ?? ""),
    enabled: !!profile?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Track which field was copied (for visual feedback)
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Copy a field value to clipboard with haptic feedback
  const handleCopyField = useCallback(async (value: string, fieldName: string) => {
    if (!value || value === "-") return;
    await Clipboard.setStringAsync(value);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 1500);
  }, []);

  // Image upload state
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Handle image picker and upload
  const handlePickImage = useCallback(async () => {
    // Immediate haptic feedback for button press
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!profile?.id) return;

    // Request permissions
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      showWarning({
        title: t("common.permissionRequired"),
        message: t("instructor.profile.galleryPermissionMessage"),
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
    const MAX_SIZE = 5 * 1024 * 1024; // 5MB
    if (asset.fileSize && asset.fileSize > MAX_SIZE) {
      showError({
        title: t("common.error"),
        message: t("instructor.profile.imageTooLarge"),
      });
      return;
    }

    // Prepare file data
    const fileName = asset.uri.split("/").pop() || "profile.jpg";
    const fileType = asset.mimeType || "image/jpeg";

    try {
      setIsUploadingImage(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      await updateInstructorProfileImage(profile.id, {
        uri: asset.uri,
        name: fileName,
        type: fileType,
      });

      // Refresh profile data to show new image
      await refetch();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error("Image upload failed:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showError({
        title: t("common.error"),
        message: t("instructor.profile.imageUploadFailed"),
      });
    } finally {
      setIsUploadingImage(false);
    }
  }, [profile?.id, t, refetch, showWarning, showError]);

  // Animation values for staggered entry
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const headerSlideAnim = useRef(new Animated.Value(20)).current;
  const personalInfoFadeAnim = useRef(new Animated.Value(0)).current;
  const personalInfoSlideAnim = useRef(new Animated.Value(20)).current;
  const vehicleFadeAnim = useRef(new Animated.Value(0)).current;
  const vehicleSlideAnim = useRef(new Animated.Value(20)).current;
  const classesFadeAnim = useRef(new Animated.Value(0)).current;
  const classesSlideAnim = useRef(new Animated.Value(20)).current;
  const workPlanFadeAnim = useRef(new Animated.Value(0)).current;
  const workPlanSlideAnim = useRef(new Animated.Value(20)).current;
  const buttonsFadeAnim = useRef(new Animated.Value(0)).current;
  const buttonsSlideAnim = useRef(new Animated.Value(20)).current;

  // Run entrance animations
  useEffect(() => {
    if (isLoading) return;

    const animationConfig = {
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    };

    const animations = [
      { fade: headerFadeAnim, slide: headerSlideAnim },
      { fade: personalInfoFadeAnim, slide: personalInfoSlideAnim },
      { fade: vehicleFadeAnim, slide: vehicleSlideAnim },
      { fade: classesFadeAnim, slide: classesSlideAnim },
      { fade: workPlanFadeAnim, slide: workPlanSlideAnim },
      { fade: buttonsFadeAnim, slide: buttonsSlideAnim },
    ];

    animations.forEach((anim, index) => {
      setTimeout(() => {
        Animated.parallel([
          Animated.timing(anim.fade, { toValue: 1, ...animationConfig }),
          Animated.timing(anim.slide, { toValue: 0, ...animationConfig }),
        ]).start();
      }, STAGGER_DELAY * index);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  const handleLogout = async () => {
    setShowLogoutConfirm(false);
    await logout();
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch();
    refetchSuccessRate();
    setTimeout(() => setRefreshing(false), 1000);
  }, [refetch, refetchSuccessRate]);

  // Get instructor ID display
  const instructorId = profile?.id ? `${profile.id.toUpperCase()}` : "INST-0000";

  // Skill tags
  const skills = [t("instructor.profile.certifiedInstructor")];

  // Stats from real data
  const totalLessons = profile?.training_appointments?.length || 0;
  const totalStudents = studentCount;
  // Use real success rate from API, or null if not available
  const successRate = successRateData?.success_rate;

  // Contact and personal info from profile
  const personalInfo = {
    email: profile?.email || "-",
    phone: profile?.telephone || "-",
    address: formatAddress(profile?.address, profile?.city, profile?.postcode),
    birthday: profile?.birthday
      ? format(parseISO(profile.birthday), "dd. MMMM yyyy", { locale: de })
      : "-",
    gender: profile?.gender || "-",
    branch: profile?.branch?.name || "-",
    activeSince: profile?.active_since
      ? format(parseISO(profile.active_since), "MMMM yyyy", { locale: de })
      : "-",
  };

  // Work schedule
  const getAvailabilityDisplay = () => {
    if (!profile?.availability || profile.availability.length === 0) {
      return "Mo-Fr, 09:00 - 17:00";
    }
    // Get first available day's schedule
    const firstAvail = profile.availability.find((a) => a.is_available);
    if (firstAvail) {
      return `Mo-Fr, ${firstAvail.from_time} - ${firstAvail.till_time}`;
    }
    return "Mo-Fr, 09:00 - 17:00";
  };

  // Determine if we're in initial loading state (no cached data)
  const isInitialLoading = isLoading && !profile;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.topHeader}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>{t("instructor.profile.myProfile")}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Profile Header */}
        <Animated.View
          style={[
            styles.profileHeader,
            !isInitialLoading && {
              opacity: headerFadeAnim,
              transform: [{ translateY: headerSlideAnim }],
            },
          ]}
        >
          {isInitialLoading ? (
            <>
              {/* Skeleton Avatar */}
              <View style={styles.avatarContainer}>
                <SkeletonAvatar size={96} />
              </View>

              {/* Skeleton Name */}
              <SkeletonText width={160} height={24} style={{ marginBottom: 8 }} />

              {/* Skeleton ID */}
              <SkeletonText width={100} height={14} style={{ marginBottom: 16 }} />

              {/* Skeleton Skill Tags */}
              <View style={[styles.skillTags, { marginBottom: 24 }]}>
                <Skeleton width={100} height={28} borderRadius={14} />
                <Skeleton width={120} height={28} borderRadius={14} />
                <Skeleton width={80} height={28} borderRadius={14} />
              </View>

              {/* Skeleton Stats Row */}
              <View style={styles.statsRow}>
                <SkeletonBox height={80} borderRadius={12} style={{ flex: 1 }} />
                <SkeletonBox height={80} borderRadius={12} style={{ flex: 1 }} />
                <SkeletonBox height={80} borderRadius={12} style={{ flex: 1 }} />
              </View>
            </>
          ) : (
            <>
              {/* Avatar with Camera Button */}
              <View style={styles.avatarContainer}>
                <Avatar source={profile?.image?.url} name={fullName} size="3xl" />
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

              {/* Name */}
              <Text style={styles.profileName}>{fullName || "—"}</Text>

              {/* Instructor ID */}
              <Text style={styles.instructorId}>ID: {instructorId}</Text>

              {/* Skill Tags */}
              <View style={styles.skillTags}>
                {skills.map((skill, index) => (
                  <View key={index} style={styles.skillTag}>
                    <Text style={styles.skillTagText}>{skill}</Text>
                  </View>
                ))}
              </View>

              {/* Stats Row */}
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{totalLessons.toLocaleString()}</Text>
                  <Text style={styles.statLabel}>{t("instructor.profile.totalLessons")}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{totalStudents}</Text>
                  <Text style={styles.statLabel}>{t("instructor.profile.totalStudents")}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>
                    {successRate !== null && successRate !== undefined ? `${successRate}%` : "-"}
                  </Text>
                  <Text style={styles.statLabel}>{t("instructor.profile.successRate")}</Text>
                </View>
              </View>
            </>
          )}
        </Animated.View>

        {/* Persönliche Informationen Section */}
        <Animated.View
          style={[
            styles.section,
            !isInitialLoading && {
              opacity: personalInfoFadeAnim,
              transform: [{ translateY: personalInfoSlideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitleStandalone}>{t("instructor.profile.personalInfo")}</Text>

          <View style={styles.card}>
            {isInitialLoading ? (
              <>
                {/* Skeleton Email */}
                <SkeletonText width={100} height={12} style={{ marginBottom: 8, marginTop: 4 }} />
                <View style={styles.fieldRow}>
                  <Skeleton width={18} height={18} borderRadius={4} />
                  <SkeletonText width="70%" height={15} />
                </View>

                {/* Skeleton Phone */}
                <SkeletonText width={100} height={12} style={{ marginBottom: 8, marginTop: 4 }} />
                <View style={styles.fieldRow}>
                  <Skeleton width={18} height={18} borderRadius={4} />
                  <SkeletonText width="50%" height={15} />
                </View>

                {/* Skeleton Address */}
                <SkeletonText width={100} height={12} style={{ marginBottom: 8, marginTop: 4 }} />
                <View style={[styles.fieldRow, styles.fieldRowLast]}>
                  <Skeleton width={18} height={18} borderRadius={4} />
                  <SkeletonText width="80%" height={15} />
                </View>
              </>
            ) : (
              <>
                {/* Email - Tap to copy */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.emailAddress")}</Text>
                <Pressable
                  style={[
                    styles.fieldRow,
                    styles.fieldRowCopyable,
                    copiedField === "email" && styles.fieldRowCopied,
                  ]}
                  onPress={() => handleCopyField(personalInfo.email, "email")}
                >
                  <Mail
                    size={18}
                    color={copiedField === "email" ? colors.success : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.fieldValue,
                      copiedField === "email" && { color: colors.success },
                    ]}
                  >
                    {copiedField === "email" ? t("common.copied") : personalInfo.email}
                  </Text>
                  {copiedField === "email" ? (
                    <Check size={16} color={colors.success} />
                  ) : (
                    <Copy size={16} color={colors.textTertiary} />
                  )}
                </Pressable>

                {/* Phone - Tap to copy */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.phoneNumber")}</Text>
                <Pressable
                  style={[
                    styles.fieldRow,
                    styles.fieldRowCopyable,
                    copiedField === "phone" && styles.fieldRowCopied,
                  ]}
                  onPress={() => handleCopyField(personalInfo.phone, "phone")}
                >
                  <Phone
                    size={18}
                    color={copiedField === "phone" ? colors.success : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.fieldValue,
                      copiedField === "phone" && { color: colors.success },
                    ]}
                  >
                    {copiedField === "phone" ? t("common.copied") : personalInfo.phone}
                  </Text>
                  {copiedField === "phone" ? (
                    <Check size={16} color={colors.success} />
                  ) : (
                    <Copy size={16} color={colors.textTertiary} />
                  )}
                </Pressable>

                {/* Birthday */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.birthdate")}</Text>
                <View style={styles.fieldRow}>
                  <Cake size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{personalInfo.birthday}</Text>
                </View>

                {/* Gender */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.gender")}</Text>
                <View style={styles.fieldRow}>
                  <User size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{personalInfo.gender}</Text>
                </View>

                {/* Address - Tap to copy */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.residentialAddress")}</Text>
                <Pressable
                  style={[
                    styles.fieldRow,
                    styles.fieldRowCopyable,
                    copiedField === "address" && styles.fieldRowCopied,
                  ]}
                  onPress={() => handleCopyField(personalInfo.address, "address")}
                >
                  <MapPin
                    size={18}
                    color={copiedField === "address" ? colors.success : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.fieldValue,
                      copiedField === "address" && { color: colors.success },
                    ]}
                  >
                    {copiedField === "address" ? t("common.copied") : personalInfo.address}
                  </Text>
                  {copiedField === "address" ? (
                    <Check size={16} color={colors.success} />
                  ) : (
                    <Copy size={16} color={colors.textTertiary} />
                  )}
                </Pressable>

                {/* Branch */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.branch")}</Text>
                <View style={styles.fieldRow}>
                  <Building2 size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{personalInfo.branch}</Text>
                </View>

                {/* Active Since */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.activeSince")}</Text>
                <View style={[styles.fieldRow, styles.fieldRowLast]}>
                  <Briefcase size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{personalInfo.activeSince}</Text>
                </View>
              </>
            )}
          </View>
        </Animated.View>

        {/* Zugewiesenes Fahrzeug Section */}
        <Animated.View
          style={[
            styles.section,
            !isInitialLoading && {
              opacity: vehicleFadeAnim,
              transform: [{ translateY: vehicleSlideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitleStandalone}>
            {t("instructor.profile.assignedVehicle")}
            {profile?.vehicles && profile.vehicles.length > 1 && ` (${profile.vehicles.length})`}
          </Text>

          <VehicleCarousel vehicles={profile?.vehicles || []} isLoading={isInitialLoading} />
        </Animated.View>

        {/* Zugewiesene Klassen Section */}
        <Animated.View
          style={[
            styles.section,
            !isInitialLoading && {
              opacity: classesFadeAnim,
              transform: [{ translateY: classesSlideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitleStandalone}>
            {t("instructor.profile.assignedClasses")}
            {profile?.classes && profile.classes.length > 0 && ` (${profile.classes.length})`}
          </Text>

          {isInitialLoading ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.classesScrollContent}
            >
              {[1, 2, 3].map((i) => (
                <View key={i} style={styles.classCardSkeleton}>
                  <SkeletonBox width={40} height={40} borderRadius={10} />
                  <SkeletonText width={80} height={16} style={{ marginTop: 8 }} />
                  <SkeletonText width={60} height={12} style={{ marginTop: 4 }} />
                </View>
              ))}
            </ScrollView>
          ) : profile?.classes && profile.classes.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.classesScrollContent}
            >
              {profile.classes.map((classItem) => (
                <View key={classItem.id} style={styles.classCard}>
                  <View style={[styles.classCardIcon, { backgroundColor: colors.primary + "15" }]}>
                    <GraduationCap size={22} color={colors.primary} />
                  </View>
                  <Text style={styles.classCardName} numberOfLines={1}>
                    {classItem.name}
                  </Text>
                  {classItem.category && (
                    <Text style={styles.classCardCategory} numberOfLines={1}>
                      {classItem.category}
                    </Text>
                  )}
                  <View
                    style={[
                      styles.classStatusBadge,
                      {
                        backgroundColor: classItem.is_active
                          ? colors.success + "15"
                          : colors.textSecondary + "15",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.classStatusText,
                        {
                          color: classItem.is_active ? colors.success : colors.textSecondary,
                        },
                      ]}
                    >
                      {classItem.is_active
                        ? t("instructor.profile.classActive")
                        : t("instructor.profile.classInactive")}
                    </Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.emptyClassesCard}>
              <View style={[styles.emptyClassesIcon, { backgroundColor: colors.border }]}>
                <GraduationCap size={32} color={colors.textSecondary} />
              </View>
              <Text style={styles.emptyClassesTitle}>
                {t("instructor.profile.noClassesAssigned")}
              </Text>
              <Text style={styles.emptyClassesDescription}>
                {t("instructor.profile.noClassesDescription")}
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Arbeitsplan Section */}
        <Animated.View
          style={[
            styles.section,
            !isInitialLoading && {
              opacity: workPlanFadeAnim,
              transform: [{ translateY: workPlanSlideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitleStandalone}>{t("instructor.profile.workSchedule")}</Text>

          <View style={styles.card}>
            {isInitialLoading ? (
              <>
                {/* Skeleton Work Plan Row 1 */}
                <View style={styles.workPlanRow}>
                  <SkeletonBox width={40} height={40} borderRadius={10} />
                  <View style={[styles.workPlanInfo, { marginLeft: 12 }]}>
                    <SkeletonText width={140} height={15} style={{ marginBottom: 4 }} />
                    <SkeletonText width={120} height={13} />
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Skeleton Work Plan Row 2 */}
                <View style={[styles.workPlanRow, styles.workPlanRowLast]}>
                  <SkeletonBox width={40} height={40} borderRadius={10} />
                  <View style={[styles.workPlanInfo, { marginLeft: 12 }]}>
                    <SkeletonText width={120} height={15} style={{ marginBottom: 4 }} />
                    <SkeletonText width={150} height={13} />
                  </View>
                </View>
              </>
            ) : (
              <>
                {/* Standard Availability */}
                <Pressable
                  style={styles.workPlanRow}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push("/(instructor)/availability");
                  }}
                >
                  <View style={[styles.workPlanIcon, { backgroundColor: colors.primary + "15" }]}>
                    <Calendar size={20} color={colors.primary} />
                  </View>
                  <View style={styles.workPlanInfo}>
                    <Text style={styles.workPlanTitle}>
                      {t("instructor.profile.standardAvailability")}
                    </Text>
                    <Text style={styles.workPlanSubtitle}>{getAvailabilityDisplay()}</Text>
                  </View>
                  <ChevronRight size={20} color={colors.textSecondary} />
                </Pressable>

                <View style={styles.divider} />

                {/* Vacation Requests */}
                <Pressable style={[styles.workPlanRow, styles.workPlanRowLast]}>
                  <View style={[styles.workPlanIcon, { backgroundColor: colors.error + "15" }]}>
                    <View style={styles.vacationIndicator} />
                  </View>
                  <View style={styles.workPlanInfo}>
                    <Text style={styles.workPlanTitle}>
                      {t("instructor.profile.vacationRequests")}
                    </Text>
                    <Text style={styles.workPlanSubtitle}>
                      {t("instructor.profile.noVacationRequests")}
                    </Text>
                  </View>
                  <ChevronRight size={20} color={colors.textSecondary} />
                </Pressable>
              </>
            )}
          </View>
        </Animated.View>

        {/* Action Buttons */}
        <Animated.View
          style={[
            styles.actionButtons,
            !isInitialLoading && {
              opacity: buttonsFadeAnim,
              transform: [{ translateY: buttonsSlideAnim }],
            },
          ]}
        >
          {isInitialLoading ? (
            <SkeletonBox height={52} borderRadius={24} />
          ) : (
            <Button
              title={t("auth.logout")}
              variant="outline"
              color="danger"
              leftIcon={<LogOut size={18} color={colors.error} />}
              onPress={() => setShowLogoutConfirm(true)}
              fullWidth
            />
          )}
        </Animated.View>

        {/* Version Info */}
        <Text style={styles.versionText}>
          App-Version {Application.nativeApplicationVersion || Application.applicationId || "1.0.0"}{" "}
          • Build {Application.nativeBuildVersion || "1"}
        </Text>
      </ScrollView>

      {/* Logout Confirmation Bottom Sheet */}
      <BottomSheet
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        showCloseButton={false}
        showHandle={true}
      >
        <View style={styles.logoutContent}>
          {/* Warning Icon */}
          <View style={styles.logoutIcon}>
            <AlertTriangle size={32} color={colors.error} />
          </View>

          {/* Title */}
          <Text style={styles.logoutTitle}>{t("auth.logout")}</Text>

          {/* Message */}
          <Text style={styles.logoutMessage}>{t("auth.logoutConfirmMessage")}</Text>

          {/* Buttons */}
          <View style={styles.logoutButtons}>
            <Button title={t("auth.logout")} color="danger" onPress={handleLogout} fullWidth />
            <Button
              title={t("common.cancel")}
              variant="outline"
              onPress={() => setShowLogoutConfirm(false)}
              fullWidth
            />
          </View>
        </View>
      </BottomSheet>

      <FeedbackModalComponent />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
  },
  headerSpacer: {
    width: 44,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  profileHeader: {
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 16,
  },
  cameraButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  cameraButtonDisabled: {
    opacity: 0.7,
  },
  profileName: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 8,
    color: colors.text,
  },
  instructorId: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  skillTags: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginBottom: 24,
  },
  skillTag: {
    backgroundColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  skillTagText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
  },
  statLabel: {
    fontSize: 11,
    marginTop: 4,
    textAlign: "center",
    color: colors.textSecondary,
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.primary,
  },
  sectionTitleStandalone: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  fieldLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 14,
    borderRadius: 12,
    gap: 12,
    marginBottom: 12,
  },
  fieldRowLast: {
    marginBottom: 0,
  },
  fieldRowCopyable: {
    // Visual hint that field is tappable
  },
  fieldRowCopied: {
    backgroundColor: colors.success + "15",
    borderWidth: 1,
    borderColor: colors.success + "30",
  },
  fieldValue: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  workPlanRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
  },
  workPlanRowLast: {
    paddingBottom: 0,
  },
  workPlanIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  workPlanInfo: {
    flex: 1,
  },
  workPlanTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 2,
  },
  workPlanSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  vacationIndicator: {
    width: 16,
    height: 16,
    borderRadius: 4,
    backgroundColor: colors.error,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  // Classes section styles
  classesScrollContent: {
    paddingRight: 16,
    gap: 12,
  },
  classCard: {
    width: 140,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  classCardSkeleton: {
    width: 140,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  classCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  classCardName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
    marginBottom: 2,
  },
  classCardCategory: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 8,
  },
  classStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  classStatusText: {
    fontSize: 11,
    fontWeight: "500",
  },
  emptyClassesCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  emptyClassesIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyClassesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  emptyClassesDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
  },
  actionButtons: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  versionText: {
    fontSize: 12,
    textAlign: "center",
    color: colors.textSecondary,
    marginBottom: 16,
  },
  logoutContent: {
    alignItems: "center",
  },
  logoutIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  logoutTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
    textAlign: "center",
  },
  logoutMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 24,
  },
  logoutButtons: {
    flexDirection: "column",
    width: "100%",
    gap: 8,
  },
}));
