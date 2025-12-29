/**
 * Instructor Detail Screen
 * Shows full instructor profile with contact options, availability, and appointments
 */

import { useRef, useEffect, useMemo, useCallback } from "react";
import { View, Text, ScrollView, Pressable, Animated, Linking, Alert, Image } from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Phone,
  Mail,
  Calendar,
  Clock,
  CalendarPlus,
  BookOpen,
  Copy,
  Check,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTranslation } from "@/i18n";
import { useStudentInstructors } from "@/hooks/useStudentInstructors";
import { useStudentLessons } from "@/hooks/useStudentLessons";
import { useCopyToClipboard } from "@/hooks";
import { createThemedStyles, useStyles, spacing, borderRadius } from "@/styles";
import {
  Badge,
  Skeleton,
  SkeletonBox,
  SkeletonText,
  EmptyState,
  HtmlContent,
} from "@/components/ui";
import { LessonListItem } from "@/components/student";
import { getInitials } from "@/utils";

// Constants
const MAX_LESSONS_DISPLAYED = 5;
const MILLISECONDS_PER_YEAR = 1000 * 60 * 60 * 24 * 365;

// Day order for sorting (Monday first, Sunday last)
const DAY_ORDER: Record<string, number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
} as const;

// Translation keys for day names
const DAY_TRANSLATION_KEYS: Record<string, string> = {
  MONDAY: "common.days.monday",
  TUESDAY: "common.days.tuesday",
  WEDNESDAY: "common.days.wednesday",
  THURSDAY: "common.days.thursday",
  FRIDAY: "common.days.friday",
  SATURDAY: "common.days.saturday",
  SUNDAY: "common.days.sunday",
} as const;

/**
 * Calculate years active from active_since date
 */
function calculateYearsActive(activeSince?: string | null): number | null {
  if (!activeSince) return null;
  const startDate = new Date(activeSince);
  const now = new Date();
  const years = Math.floor((now.getTime() - startDate.getTime()) / MILLISECONDS_PER_YEAR);
  return years > 0 ? years : 1;
}

/**
 * Format time string (HH:MM:SS to HH:MM)
 */
function formatTimeSlot(time: string): string {
  return time.slice(0, 5);
}

export default function InstructorDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const styles = useScreenStyles();
  const { colors, palette } = useStyles();
  const { t } = useTranslation();

  // Use the reusable copy-to-clipboard hook for both phone and email
  const {
    isCopied: copiedPhone,
    scaleAnim: copyPhoneAnim,
    copyToClipboard: copyPhone,
  } = useCopyToClipboard();

  const {
    isCopied: copiedEmail,
    scaleAnim: copyEmailAnim,
    copyToClipboard: copyEmail,
  } = useCopyToClipboard();

  // Fetch instructors and find the one with matching ID
  const { instructors, isLoading } = useStudentInstructors();
  const instructor = useMemo(() => instructors.find((i) => i.id === id) || null, [instructors, id]);

  // Fetch lessons with this instructor
  const {
    upcomingLessons,
    isLoading: lessonsLoading,
    formatLessonDate,
    formatLessonTime,
    getLessonTypeLabel,
  } = useStudentLessons();

  // Filter lessons for this instructor
  const instructorLessons = useMemo(() => {
    if (!id) return [];
    return upcomingLessons
      .filter((lesson) => lesson.instructor?.id === id)
      .slice(0, MAX_LESSONS_DISPLAYED)
      .map((lesson) => ({
        id: lesson.id,
        title: getLessonTypeLabel(lesson.type),
        date: formatLessonDate(lesson),
        time: formatLessonTime(lesson).split(" - ")[0] + " Uhr",
        duration: `${lesson.duration_minutes} Min.`,
        status: lesson.status === "PLANNED" ? ("planned" as const) : ("important" as const),
      }));
  }, [upcomingLessons, id, formatLessonDate, formatLessonTime, getLessonTypeLabel]);

  // Localized day names - maps enum values to translated names
  const dayNames = useMemo(() => {
    const names: Record<string, string> = {};
    for (const [day, key] of Object.entries(DAY_TRANSLATION_KEYS)) {
      names[day] = t(key);
    }
    return names;
  }, [t]);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Run entrance animation
  useEffect(() => {
    if (!isLoading && instructor) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isLoading, instructor, fadeAnim, slideAnim]);

  // Derived values - memoized for stable references
  const { fullName, initials, yearsActive, trainingClasses, imageUrl, availability } = useMemo(
    () => ({
      fullName: instructor ? `${instructor.first_name} ${instructor.last_name}` : "",
      initials: instructor ? getInitials(`${instructor.first_name} ${instructor.last_name}`) : "",
      yearsActive: instructor ? calculateYearsActive(instructor.active_since) : null,
      trainingClasses: instructor?.training_classes ?? [],
      imageUrl: instructor?.image?.url,
      availability: instructor?.availability ?? [],
    }),
    [instructor]
  );

  // Group availability by day (day is a string enum like "MONDAY", "TUESDAY", etc.)
  const availabilityByDay = useMemo(() => {
    if (!availability.length) return [];

    const grouped = availability.reduce<Record<string, typeof availability>>((acc, slot) => {
      if (!slot.is_available) return acc;
      const dayKey = String(slot.day); // Ensure it's a string
      if (!acc[dayKey]) {
        acc[dayKey] = [];
      }
      const daySlots = acc[dayKey];
      if (daySlots) {
        daySlots.push(slot);
      }
      return acc;
    }, {});

    return Object.entries(grouped)
      .map(([day, slots]) => ({
        day,
        dayName: dayNames[day] || day,
        slots: slots.sort((a, b) => a.from_time.localeCompare(b.from_time)),
      }))
      .sort((a, b) => {
        // Sort by day order (Monday first, Sunday last)
        const aOrder = DAY_ORDER[a.day] ?? 99;
        const bOrder = DAY_ORDER[b.day] ?? 99;
        return aOrder - bOrder;
      });
  }, [availability, dayNames]);

  // Handlers - wrapped in useCallback for stable references
  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  const handleCall = useCallback(() => {
    if (!instructor?.telephone) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    Alert.alert(
      t("student.dashboard.callConfirmTitle"),
      t("student.dashboard.callConfirmMessage", { name: fullName }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("student.dashboard.call"),
          onPress: () => {
            const phoneNumber = instructor.telephone.replace(/\s/g, "");
            Linking.openURL(`tel:${phoneNumber}`).catch(() => {
              Alert.alert(t("common.error"), t("student.instructorDetail.callError"));
            });
          },
        },
      ]
    );
  }, [instructor?.telephone, fullName, t]);

  const handleMessage = useCallback(() => {
    if (!instructor?.email) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    Alert.alert(
      t("student.dashboard.messageConfirmTitle"),
      t("student.dashboard.messageConfirmMessage", { name: fullName }),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("student.dashboard.message"),
          onPress: () => {
            Linking.openURL(`mailto:${instructor.email}`).catch(() => {
              Alert.alert(t("common.error"), t("student.instructorDetail.messageError"));
            });
          },
        },
      ]
    );
  }, [instructor?.email, fullName, t]);

  // Use the reusable hook for clipboard - simpler than manual implementation
  const handleCopyPhone = useCallback(() => {
    if (instructor?.telephone) {
      copyPhone(instructor.telephone);
    }
  }, [instructor?.telephone, copyPhone]);

  const handleCopyEmail = useCallback(() => {
    if (instructor?.email) {
      copyEmail(instructor.email);
    }
  }, [instructor?.email, copyEmail]);

  const handleBookLesson = useCallback(() => {
    if (!instructor) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Navigate to booking with instructor pre-selected
    router.push({
      pathname: "/booking",
      params: { instructorId: instructor.id },
    } as never);
  }, [instructor]);

  const handleLessonPress = useCallback((lessonId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/lessons/${lessonId}` as never);
  }, []);

  // Loading state
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          <SkeletonText width={150} height={20} />
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.profileSection}>
            <Skeleton circle height={100} />
            <SkeletonText width={180} height={24} style={{ marginTop: 16 }} />
            <SkeletonText width={120} height={16} style={{ marginTop: 8 }} />
          </View>
          <SkeletonBox height={60} borderRadius={12} style={{ marginBottom: 24 }} />
          <SkeletonBox height={100} borderRadius={12} style={{ marginBottom: 24 }} />
          <SkeletonBox height={150} borderRadius={12} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Not found state
  if (!instructor) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleBack}>
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{t("student.instructorDetail.title")}</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={<BookOpen size={48} color={colors.textSecondary} />}
            title={t("student.instructorDetail.notFound")}
            description={t("student.instructorDetail.notFoundDesc")}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {fullName}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Profile Section */}
          <View style={styles.profileSection}>
            <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.avatarImage} />
              ) : (
                <Text style={[styles.initialsText, { color: palette.common.white }]}>
                  {initials}
                </Text>
              )}
            </View>
            <Text style={styles.fullName}>{fullName}</Text>
            <Text style={styles.roleLabel}>{t("student.instructorDetail.instructor")}</Text>

            {/* Training classes badges */}
            {trainingClasses.length > 0 && (
              <View style={styles.classesBadges}>
                {trainingClasses.map((cls) => (
                  <Badge key={cls} label={cls} variant="primary" size="sm" />
                ))}
              </View>
            )}

            {/* Years active */}
            {yearsActive !== null && (
              <View style={styles.yearsRow}>
                <Calendar size={14} color={colors.textSecondary} />
                <Text style={styles.yearsText}>
                  {t("student.dashboard.yearsActive", { years: yearsActive })}
                </Text>
              </View>
            )}
          </View>

          {/* Contact Buttons */}
          <View style={styles.contactButtons}>
            <Pressable
              style={({ pressed }) => [
                styles.contactButton,
                styles.callButton,
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleCall}
              disabled={!instructor.telephone}
            >
              <Phone size={20} color={palette.common.white} />
              <Text style={styles.callButtonText}>{t("student.dashboard.call")}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.contactButton,
                styles.messageButton,
                { borderColor: colors.border },
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleMessage}
              disabled={!instructor.email}
            >
              <Mail size={20} color={colors.text} />
              <Text style={[styles.messageButtonText, { color: colors.text }]}>
                {t("student.dashboard.message")}
              </Text>
            </Pressable>
          </View>

          {/* About Section */}
          {instructor.additional_info && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("student.instructorDetail.about")}</Text>
              <View
                style={[
                  styles.card,
                  styles.aboutCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <HtmlContent content={instructor.additional_info} />
              </View>
            </View>
          )}

          {/* Contact Info Section - Improved with dividers and copy */}
          {(instructor.telephone || instructor.email) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("student.instructorDetail.contact")}</Text>
              <View
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                {instructor.telephone && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.contactInfoRow,
                      pressed && { backgroundColor: `${colors.primary}10` },
                    ]}
                    onPress={handleCopyPhone}
                  >
                    <View
                      style={[styles.contactIconBg, { backgroundColor: `${colors.primary}15` }]}
                    >
                      <Phone size={18} color={colors.primary} />
                    </View>
                    <View style={styles.contactInfoContent}>
                      <Text style={[styles.contactInfoLabel, { color: colors.textSecondary }]}>
                        {t("student.instructorDetail.phone")}
                      </Text>
                      <Text style={[styles.contactInfoValue, { color: colors.text }]}>
                        {instructor.telephone}
                      </Text>
                    </View>
                    <Animated.View style={{ transform: [{ scale: copyPhoneAnim }] }}>
                      {copiedPhone ? (
                        <Check size={20} color={colors.success} />
                      ) : (
                        <Copy size={20} color={colors.textSecondary} />
                      )}
                    </Animated.View>
                  </Pressable>
                )}

                {instructor.telephone && instructor.email && (
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                )}

                {instructor.email && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.contactInfoRow,
                      pressed && { backgroundColor: `${colors.primary}10` },
                    ]}
                    onPress={handleCopyEmail}
                  >
                    <View
                      style={[styles.contactIconBg, { backgroundColor: `${colors.primary}15` }]}
                    >
                      <Mail size={18} color={colors.primary} />
                    </View>
                    <View style={styles.contactInfoContent}>
                      <Text style={[styles.contactInfoLabel, { color: colors.textSecondary }]}>
                        {t("student.instructorDetail.email")}
                      </Text>
                      <Text
                        style={[styles.contactInfoValue, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {instructor.email}
                      </Text>
                    </View>
                    <Animated.View style={{ transform: [{ scale: copyEmailAnim }] }}>
                      {copiedEmail ? (
                        <Check size={20} color={colors.success} />
                      ) : (
                        <Copy size={20} color={colors.textSecondary} />
                      )}
                    </Animated.View>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Availability Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("student.instructorDetail.availability")}</Text>
            <View
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              {availabilityByDay.length > 0 ? (
                availabilityByDay.map((day, index) => (
                  <View
                    key={`day-${day.dayName}-${index}`}
                    style={[
                      styles.availabilityRow,
                      index < availabilityByDay.length - 1 && {
                        borderBottomWidth: 1,
                        borderBottomColor: colors.border,
                      },
                    ]}
                  >
                    <Text style={[styles.dayName, { color: colors.text }]}>{day.dayName}</Text>
                    <View style={styles.slotsContainer}>
                      {day.slots.map((slot, slotIndex) => (
                        <View key={slot.id || slotIndex} style={styles.slotRow}>
                          <Clock size={14} color={colors.textSecondary} />
                          <Text style={[styles.slotTime, { color: colors.textSecondary }]}>
                            {formatTimeSlot(slot.from_time)} - {formatTimeSlot(slot.till_time)}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))
              ) : (
                <View style={styles.noAvailability}>
                  <Clock size={24} color={colors.textTertiary} />
                  <Text style={[styles.noAvailabilityText, { color: colors.textSecondary }]}>
                    {t("student.instructorDetail.noAvailability")}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Appointments Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("student.instructorDetail.appointments")}</Text>
            {lessonsLoading ? (
              <View style={styles.lessonsContainer}>
                <SkeletonBox height={80} borderRadius={12} />
                <SkeletonBox height={80} borderRadius={12} />
              </View>
            ) : instructorLessons.length > 0 ? (
              <View style={styles.lessonsContainer}>
                {instructorLessons.map((lesson) => (
                  <LessonListItem
                    key={lesson.id}
                    lesson={lesson}
                    onPress={() => handleLessonPress(lesson.id)}
                  />
                ))}
              </View>
            ) : (
              <View
                style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={styles.noAvailability}>
                  <Calendar size={24} color={colors.textTertiary} />
                  <Text style={[styles.noAvailabilityText, { color: colors.textSecondary }]}>
                    {t("student.instructorDetail.noAppointments")}
                  </Text>
                </View>
              </View>
            )}
          </View>
        </Animated.View>
      </ScrollView>

      {/* Book Lesson FAB */}
      <View style={styles.fabContainer}>
        <Pressable
          style={({ pressed }) => [
            styles.fab,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.9 },
          ]}
          onPress={handleBookLesson}
        >
          <CalendarPlus size={22} color={palette.common.white} />
          <Text style={styles.fabText}>{t("student.instructorDetail.bookLesson")}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: -spacing[2],
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
    textAlign: "center",
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: 120,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    padding: spacing[4],
  },

  // Profile section
  profileSection: {
    alignItems: "center",
    marginBottom: spacing[6],
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 100,
    height: 100,
  },
  initialsText: {
    fontSize: 32,
    fontWeight: "600",
  },
  fullName: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginTop: spacing[4],
    textAlign: "center",
  },
  roleLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing[1],
  },
  classesBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing[2],
    marginTop: spacing[3],
  },
  yearsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    marginTop: spacing[2],
  },
  yearsText: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  // Contact buttons
  contactButtons: {
    flexDirection: "row",
    gap: spacing[3],
    marginBottom: spacing[6],
  },
  contactButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[3],
    borderRadius: borderRadius.lg,
    gap: spacing[2],
  },
  callButton: {
    backgroundColor: colors.primary,
  },
  callButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  messageButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
  },
  messageButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },

  // Sections
  section: {
    marginBottom: spacing[5],
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: spacing[3],
  },
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  aboutCard: {
    padding: spacing[4],
  },
  aboutText: {
    fontSize: 15,
    lineHeight: 22,
    padding: spacing[4],
  },

  // Contact info - improved
  contactInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[4],
    gap: spacing[3],
  },
  contactIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  contactInfoContent: {
    flex: 1,
  },
  contactInfoLabel: {
    fontSize: 12,
    marginBottom: 2,
  },
  contactInfoValue: {
    fontSize: 15,
    fontWeight: "500",
  },
  divider: {
    height: 1,
    marginHorizontal: spacing[4],
  },

  // Availability
  availabilityRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
  },
  dayName: {
    fontSize: 15,
    fontWeight: "500",
    width: 100,
  },
  slotsContainer: {
    flex: 1,
    alignItems: "flex-end",
    gap: spacing[1],
  },
  slotRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  slotTime: {
    fontSize: 14,
  },
  noAvailability: {
    alignItems: "center",
    paddingVertical: spacing[6],
    gap: spacing[2],
  },
  noAvailabilityText: {
    fontSize: 14,
  },

  // Lessons
  lessonsContainer: {
    gap: spacing[3],
  },

  // FAB
  fabContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[6],
    paddingTop: spacing[3],
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  fab: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[4],
    borderRadius: borderRadius.lg,
    gap: spacing[2],
  },
  fabText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
}));
