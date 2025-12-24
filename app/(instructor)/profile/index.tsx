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
  Image,
  Switch,
  Animated,
  RefreshControl,
} from "react-native";
import { useState, useRef, useEffect, useCallback } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  Settings,
  ChevronRight,
  Mail,
  Phone,
  MapPin,
  Camera,
  Star,
  Calendar,
  Bell,
  MessageSquare,
  Globe,
  LogOut,
  AlertTriangle,
  Pencil,
  Fuel,
  Gauge,
  CheckCircle,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useAuth } from "@/hooks/useAuth";
import { useInstructorProfile } from "@/hooks/useInstructorProfile";
import {
  Avatar,
  Modal,
  Button,
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  SkeletonBox,
} from "@/components/ui";
import { ANIMATION_DURATION, ANIMATION_EASING, STAGGER_DELAY } from "@/utils/animations";
import { createThemedStyles, useStyles } from "@/styles";

export default function InstructorProfileScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t, locale } = useTranslation();
  const { logout } = useAuth();
  const { profile, isLoading, isRefetching, refetch, fullName, studentCount } =
    useInstructorProfile();

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [lessonReminders, setLessonReminders] = useState(true);
  const [studentMessages, setStudentMessages] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Animation values for staggered entry
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const headerSlideAnim = useRef(new Animated.Value(20)).current;
  const personalInfoFadeAnim = useRef(new Animated.Value(0)).current;
  const personalInfoSlideAnim = useRef(new Animated.Value(20)).current;
  const vehicleFadeAnim = useRef(new Animated.Value(0)).current;
  const vehicleSlideAnim = useRef(new Animated.Value(20)).current;
  const workPlanFadeAnim = useRef(new Animated.Value(0)).current;
  const workPlanSlideAnim = useRef(new Animated.Value(20)).current;
  const settingsFadeAnim = useRef(new Animated.Value(0)).current;
  const settingsSlideAnim = useRef(new Animated.Value(20)).current;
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
      { fade: workPlanFadeAnim, slide: workPlanSlideAnim },
      { fade: settingsFadeAnim, slide: settingsSlideAnim },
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
    setTimeout(() => setRefreshing(false), 1000);
  }, [refetch]);

  // Get instructor ID display
  const instructorId = profile?.id ? `INST-${profile.id.slice(-4).toUpperCase()}` : "INST-0000";

  // Mock rating (would come from reviews API)
  const rating = 4.9;

  // Skill tags
  const skills = [
    t("instructor.profile.certifiedInstructor"),
    t("instructor.profile.defensiveDriving"),
    t("instructor.profile.firstAid"),
  ];

  // Stats from real data
  const totalLessons = profile?.training_appointments?.length || 0;
  const totalStudents = studentCount;
  const completedLessons =
    profile?.training_appointments?.filter((apt) => apt.status === "COMPLETED").length || 0;
  const successRate = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 98;

  // Contact info from profile
  const contactInfo = {
    email: profile?.email || "-",
    phone: profile?.telephone || "-",
    address: profile?.address
      ? `${profile.address}${profile.city ? `, ${profile.city}` : ""}${profile.postcode ? `, ${profile.postcode}` : ""}`
      : "-",
  };

  // Vehicle data (from first assigned vehicle)
  const vehicle = profile?.vehicles?.[0];
  const hasVehicle = !!vehicle;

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

  // Language display
  const getLanguageDisplay = () => {
    return locale === "de" ? "Deutsch (DE)" : "English (EN)";
  };

  // Determine if we're in initial loading state (no cached data)
  const isInitialLoading = isLoading && !profile;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>{t("instructor.profile.myProfile")}</Text>
        <Pressable
          style={styles.settingsButton}
          onPress={() => router.push("/(instructor)/settings" as never)}
        >
          <Settings size={24} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing || isRefetching} onRefresh={onRefresh} />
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

              {/* Skeleton ID and Rating */}
              <View style={[styles.idRatingRow, { marginBottom: 16 }]}>
                <SkeletonText width={100} height={14} />
                <View style={{ width: 16 }} />
                <Skeleton width={50} height={24} borderRadius={12} />
              </View>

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
                <Pressable style={styles.cameraButton}>
                  <Camera size={14} color="#FFFFFF" />
                </Pressable>
              </View>

              {/* Name */}
              <Text style={styles.profileName}>{fullName || "—"}</Text>

              {/* ID and Rating */}
              <View style={styles.idRatingRow}>
                <Text style={styles.instructorId}>ID: {instructorId}</Text>
                <Text style={styles.separator}>•</Text>
                <View style={styles.ratingBadge}>
                  <Star size={12} color="#FFFFFF" fill="#FFFFFF" />
                  <Text style={styles.ratingText}>{rating}</Text>
                </View>
              </View>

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
                  <Text style={styles.statValue}>{totalLessons.toLocaleString() || "1,240"}</Text>
                  <Text style={styles.statLabel}>{t("instructor.profile.totalLessons")}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{totalStudents || "85"}</Text>
                  <Text style={styles.statLabel}>{t("instructor.profile.totalStudents")}</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{successRate}%</Text>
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
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t("instructor.profile.personalInfo")}</Text>
            <Pressable>
              <Text style={styles.editText}>{t("common.edit")}</Text>
            </Pressable>
          </View>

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
                {/* Email */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.emailAddress")}</Text>
                <View style={styles.fieldRow}>
                  <Mail size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{contactInfo.email}</Text>
                </View>

                {/* Phone */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.phoneNumber")}</Text>
                <View style={styles.fieldRow}>
                  <Phone size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{contactInfo.phone}</Text>
                </View>

                {/* Address */}
                <Text style={styles.fieldLabel}>{t("instructor.profile.residentialAddress")}</Text>
                <View style={[styles.fieldRow, styles.fieldRowLast]}>
                  <MapPin size={18} color={colors.textSecondary} />
                  <Text style={styles.fieldValue}>{contactInfo.address}</Text>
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
          </Text>

          {isInitialLoading ? (
            <View style={styles.vehicleCard}>
              {/* Skeleton Vehicle Image */}
              <SkeletonBox height={160} borderRadius={0} />

              {/* Skeleton Vehicle Info */}
              <View style={styles.vehicleInfo}>
                <View style={styles.vehicleHeader}>
                  <View>
                    <SkeletonText width={140} height={18} style={{ marginBottom: 8 }} />
                    <SkeletonText width={180} height={14} />
                  </View>
                  <View style={styles.licensePlateContainer}>
                    <SkeletonText width={60} height={11} style={{ marginBottom: 4 }} />
                    <SkeletonBox width={80} height={28} borderRadius={6} />
                  </View>
                </View>

                {/* Skeleton Vehicle Stats */}
                <View style={styles.vehicleStats}>
                  <SkeletonText width={80} height={14} />
                  <SkeletonText width={80} height={14} />
                  <SkeletonText width={80} height={14} />
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.vehicleCard}>
              {/* Vehicle Image */}
              <View style={styles.vehicleImageContainer}>
                <Image
                  source={{
                    uri: hasVehicle
                      ? "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400"
                      : "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=400",
                  }}
                  style={styles.vehicleImage}
                  resizeMode="cover"
                />
                <View style={styles.activeBadge}>
                  <Text style={styles.activeBadgeText}>{t("instructor.profile.active")}</Text>
                </View>
              </View>

              {/* Vehicle Info */}
              <View style={styles.vehicleInfo}>
                <View style={styles.vehicleHeader}>
                  <View>
                    <Text style={styles.vehicleName}>
                      {hasVehicle
                        ? `${vehicle.brand || ""} ${vehicle.model || vehicle.name}`.trim()
                        : "Toyota Corolla Hybrid"}
                    </Text>
                    <Text style={styles.vehicleDetails}>
                      {hasVehicle
                        ? `${vehicle.year || "2023"} Modell • ${vehicle.color || "Silber Metallic"}`
                        : "2023 Modell • Silber Metallic"}
                    </Text>
                  </View>
                  <View style={styles.licensePlateContainer}>
                    <Text style={styles.licensePlateLabel}>
                      {t("instructor.profile.licensePlate")}
                    </Text>
                    <View style={styles.licensePlate}>
                      <Text style={styles.licensePlateText}>
                        {hasVehicle ? vehicle.license_plate : "ABC-1234"}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Vehicle Stats */}
                <View style={styles.vehicleStats}>
                  <View style={styles.vehicleStat}>
                    <Fuel size={16} color={colors.textSecondary} />
                    <Text style={styles.vehicleStatText}>85% {t("instructor.profile.fuel")}</Text>
                  </View>
                  <View style={styles.vehicleStat}>
                    <Gauge size={16} color={colors.textSecondary} />
                    <Text style={styles.vehicleStatText}>
                      {hasVehicle ? vehicle.current_millage || "20.035 km" : "20.035 km"}
                    </Text>
                  </View>
                  <View style={styles.vehicleStat}>
                    <CheckCircle size={16} color={colors.success} />
                    <Text style={[styles.vehicleStatText, { color: colors.success }]}>
                      Service OK
                    </Text>
                  </View>
                </View>
              </View>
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
                <Pressable style={styles.workPlanRow}>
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

        {/* Einstellungen Section */}
        <Animated.View
          style={[
            styles.section,
            !isInitialLoading && {
              opacity: settingsFadeAnim,
              transform: [{ translateY: settingsSlideAnim }],
            },
          ]}
        >
          <Text style={styles.sectionTitleStandalone}>{t("instructor.profile.settings")}</Text>

          <View style={styles.card}>
            {isInitialLoading ? (
              <>
                {/* Skeleton Setting Row 1 */}
                <View style={styles.settingRow}>
                  <View style={styles.settingLeft}>
                    <Skeleton width={20} height={20} borderRadius={4} />
                    <SkeletonText width={140} height={15} style={{ marginLeft: 12 }} />
                  </View>
                  <Skeleton width={48} height={28} borderRadius={14} />
                </View>

                <View style={styles.divider} />

                {/* Skeleton Setting Row 2 */}
                <View style={styles.settingRow}>
                  <View style={styles.settingLeft}>
                    <Skeleton width={20} height={20} borderRadius={4} />
                    <SkeletonText width={160} height={15} style={{ marginLeft: 12 }} />
                  </View>
                  <Skeleton width={48} height={28} borderRadius={14} />
                </View>

                <View style={styles.divider} />

                {/* Skeleton Setting Row 3 */}
                <View style={[styles.settingRow, styles.settingRowLast]}>
                  <View style={styles.settingLeft}>
                    <Skeleton width={20} height={20} borderRadius={4} />
                    <SkeletonText width={80} height={15} style={{ marginLeft: 12 }} />
                  </View>
                  <SkeletonText width={100} height={14} />
                </View>
              </>
            ) : (
              <>
                {/* Lesson Reminders */}
                <View style={styles.settingRow}>
                  <View style={styles.settingLeft}>
                    <Bell size={20} color={colors.textSecondary} />
                    <Text style={styles.settingLabel}>
                      {t("instructor.profile.lessonReminders")}
                    </Text>
                  </View>
                  <Switch
                    value={lessonReminders}
                    onValueChange={setLessonReminders}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.divider} />

                {/* Student Messages */}
                <View style={styles.settingRow}>
                  <View style={styles.settingLeft}>
                    <MessageSquare size={20} color={colors.textSecondary} />
                    <Text style={styles.settingLabel}>
                      {t("instructor.profile.studentNotifications")}
                    </Text>
                  </View>
                  <Switch
                    value={studentMessages}
                    onValueChange={setStudentMessages}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.divider} />

                {/* Language */}
                <Pressable style={[styles.settingRow, styles.settingRowLast]}>
                  <View style={styles.settingLeft}>
                    <Globe size={20} color={colors.textSecondary} />
                    <Text style={styles.settingLabel}>{t("instructor.profile.language")}</Text>
                  </View>
                  <View style={styles.languageValue}>
                    <Text style={styles.languageText}>{getLanguageDisplay()}</Text>
                    <ChevronRight size={20} color={colors.textSecondary} />
                  </View>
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
            <>
              <SkeletonBox height={52} borderRadius={24} />
              <SkeletonBox height={52} borderRadius={24} />
            </>
          ) : (
            <>
              <Button
                title={t("instructor.profile.editProfileDetails")}
                variant="primary"
                leftIcon={<Pencil size={18} color="#FFFFFF" />}
                onPress={() => router.push("/(instructor)/settings" as never)}
                fullWidth
              />
              <Pressable style={styles.logoutButton} onPress={() => setShowLogoutConfirm(true)}>
                <LogOut size={18} color={colors.error} />
                <Text style={styles.logoutButtonText}>{t("auth.logout")}</Text>
              </Pressable>
            </>
          )}
        </Animated.View>

        {/* Version Info */}
        <Text style={styles.versionText}>App-Version 2.4.1 • Build 20231015</Text>
      </ScrollView>

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        title=""
        size="sm"
      >
        <View style={styles.logoutModal}>
          <View style={styles.logoutIcon}>
            <AlertTriangle size={32} color={colors.error} />
          </View>
          <Text style={styles.logoutTitle}>{t("auth.logout")}</Text>
          <Text style={styles.logoutMessage}>{t("auth.logoutConfirmMessage")}</Text>
          <View style={styles.logoutActions}>
            <Button title={t("auth.logout")} variant="danger" onPress={handleLogout} fullWidth />
            <Button
              title={t("common.cancel")}
              variant="outline"
              onPress={() => setShowLogoutConfirm(false)}
              fullWidth
            />
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.text,
  },
  settingsButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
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
  profileName: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 8,
    color: colors.text,
  },
  idRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  instructorId: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  separator: {
    marginHorizontal: 8,
    color: colors.textSecondary,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.warning,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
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
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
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
  editText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.primary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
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
  fieldValue: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  vehicleCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  vehicleImageContainer: {
    position: "relative",
    height: 160,
  },
  vehicleImage: {
    width: "100%",
    height: "100%",
  },
  activeBadge: {
    position: "absolute",
    top: 12,
    right: 12,
    backgroundColor: colors.success,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  activeBadgeText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  vehicleInfo: {
    padding: 16,
  },
  vehicleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  vehicleDetails: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  licensePlateContainer: {
    alignItems: "flex-end",
  },
  licensePlateLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  licensePlate: {
    backgroundColor: colors.background,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  licensePlateText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  vehicleStats: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  vehicleStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  vehicleStatText: {
    fontSize: 14,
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
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
  },
  settingRowLast: {
    paddingBottom: 0,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  settingLabel: {
    fontSize: 15,
    color: colors.text,
  },
  languageValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  languageText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  actionButtons: {
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 16,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 24,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.error,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.error,
  },
  versionText: {
    fontSize: 12,
    textAlign: "center",
    color: colors.textSecondary,
    marginBottom: 16,
  },
  logoutModal: {
    alignItems: "center",
    paddingVertical: 12,
  },
  logoutIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.error + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoutTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
    textAlign: "center",
  },
  logoutMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  logoutActions: {
    width: "100%",
    gap: 8,
  },
}));
