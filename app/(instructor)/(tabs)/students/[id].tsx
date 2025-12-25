/**
 * Student Profile Screen
 * Detailed view of a student with contact info, progress, lessons history
 * Features: Smooth animations, haptic feedback, LayoutAnimation for tabs
 */

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Animated,
  Alert,
  Linking,
  LayoutAnimation,
  Platform,
  UIManager,
} from "react-native";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Phone,
  Mail,
  Calendar,
  Clock,
  CheckCircle,
  MoreHorizontal,
  MessageCircle,
} from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";

import { useTranslation } from "@/i18n";
import { ScreenHeader, Button, Avatar } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Tab types
type ProfileTab = "lessons" | "documents" | "notes";

// Lesson status types
type LessonStatus = "completed" | "upcoming";

// Mock student data - replace with actual API data
const MOCK_STUDENTS: Record<
  string,
  {
    id: string;
    name: string;
    image: string | null;
    phone: string;
    email: string;
    enrolledDate: string;
    progress: number;
    totalHours: number;
    nextLessonDate: string;
    nextLessonTime: string;
    lessons: Array<{
      id: string;
      title: string;
      date: string;
      time: string;
      duration: string;
      status: LessonStatus;
      notes?: string;
    }>;
  }
> = {
  "1": {
    id: "1",
    name: "Sarah Jenkins",
    image: null,
    phone: "(555) 123-4567",
    email: "sarah.jenkins@bafahrschule.com",
    enrolledDate: "15. September 2024",
    progress: 12,
    totalHours: 40,
    nextLessonDate: "26. Okt 2024",
    nextLessonTime: "14:00 Uhr",
    lessons: [
      {
        id: "l1",
        title: "Einparken",
        date: "19. Okt 2024",
        time: "14:00 Uhr",
        duration: "1,5 Stunden",
        status: "completed",
        notes:
          "Gute Fortschritte bei der Einparktechnik. Schüler zeigte gutes räumliches Bewusstsein und Spiegelnutzung.",
      },
      {
        id: "l2",
        title: "Autobahnfahrt",
        date: "15. Okt 2024",
        time: "15:00 Uhr",
        duration: "2 Stunden",
        status: "completed",
        notes:
          "Einfädeln und Spurwechsel auf der Autobahn. Muss an konstanter Geschwindigkeit arbeiten.",
      },
      {
        id: "l3",
        title: "Nachtfahrt",
        date: "26. Okt 2024",
        time: "14:00 Uhr",
        duration: "1,5 Stunden",
        status: "upcoming",
      },
      {
        id: "l4",
        title: "Stadtfahrt Grundlagen",
        date: "10. Okt 2024",
        time: "10:00 Uhr",
        duration: "2 Stunden",
        status: "completed",
        notes:
          "Befolgt Verkehrsregeln. Schüler zeigt Selbstvertrauen beim Navigieren von Kreuzungen.",
      },
      {
        id: "l5",
        title: "Einführung & Sicherheit",
        date: "20. Sep 2024",
        time: "13:00 Uhr",
        duration: "1 Stunde",
        status: "completed",
        notes: "Fahrzeugbedienung und grundlegende Sicherheitsverfahren besprochen.",
      },
    ],
  },
  "2": {
    id: "2",
    name: "Michael Torres",
    image: null,
    phone: "(555) 234-5678",
    email: "michael.torres@bafahrschule.com",
    enrolledDate: "1. August 2024",
    progress: 28,
    totalHours: 40,
    nextLessonDate: "27. Okt 2024",
    nextLessonTime: "10:00 Uhr",
    lessons: [],
  },
  "3": {
    id: "3",
    name: "Emma Wilson",
    image: null,
    phone: "(555) 345-6789",
    email: "emma.wilson@bafahrschule.com",
    enrolledDate: "10. Oktober 2024",
    progress: 5,
    totalHours: 40,
    nextLessonDate: "28. Okt 2024",
    nextLessonTime: "15:00 Uhr",
    lessons: [],
  },
  "4": {
    id: "4",
    name: "David Chen",
    image: null,
    phone: "(555) 456-7890",
    email: "david.chen@bafahrschule.com",
    enrolledDate: "1. Juni 2024",
    progress: 40,
    totalHours: 40,
    nextLessonDate: "29. Okt 2024",
    nextLessonTime: "11:00 Uhr",
    lessons: [],
  },
  "5": {
    id: "5",
    name: "Jessica Martinez",
    image: null,
    phone: "(555) 567-8901",
    email: "jessica.martinez@bafahrschule.com",
    enrolledDate: "15. Juli 2024",
    progress: 18,
    totalHours: 40,
    nextLessonDate: "30. Okt 2024",
    nextLessonTime: "16:00 Uhr",
    lessons: [],
  },
};

// Circular Progress Component
function CircularProgress({
  progress,
  size = 80,
  strokeWidth = 8,
  progressColor,
  backgroundColor,
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  progressColor: string;
  backgroundColor: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Svg width={size} height={size}>
      {/* Background Circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={backgroundColor}
        strokeWidth={strokeWidth}
        fill="none"
      />
      {/* Progress Circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={progressColor}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}

export default function StudentProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [activeTab, setActiveTab] = useState<ProfileTab>("lessons");

  // Animation values
  const profileHeaderAnim = useRef(new Animated.Value(0)).current;
  const profileHeaderTranslate = useRef(new Animated.Value(20)).current;
  const contactCardAnim = useRef(new Animated.Value(0)).current;
  const contactCardTranslate = useRef(new Animated.Value(20)).current;
  const progressCardAnim = useRef(new Animated.Value(0)).current;
  const progressCardTranslate = useRef(new Animated.Value(20)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  // Get student data
  const student = id ? MOCK_STUDENTS[id] : null;

  // Calculate progress percentage
  const progressPercentage = useMemo(() => {
    if (!student) return 0;
    return Math.round((student.progress / student.totalHours) * 100);
  }, [student]);

  // Get remaining hours
  const remainingHours = useMemo(() => {
    if (!student) return 0;
    return student.totalHours - student.progress;
  }, [student]);

  // Entry animations
  useEffect(() => {
    if (student) {
      // Staggered entrance animations
      Animated.stagger(STAGGER_DELAY, [
        Animated.parallel([
          Animated.timing(profileHeaderAnim, {
            toValue: 1,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
          Animated.timing(profileHeaderTranslate, {
            toValue: 0,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(contactCardAnim, {
            toValue: 1,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
          Animated.timing(contactCardTranslate, {
            toValue: 0,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(progressCardAnim, {
            toValue: 1,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
          Animated.timing(progressCardTranslate, {
            toValue: 0,
            duration: ANIMATION_DURATION.entrance,
            easing: ANIMATION_EASING.decelerate,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(tabsAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
        Animated.timing(contentAnim, {
          toValue: 1,
          duration: ANIMATION_DURATION.entrance,
          easing: ANIMATION_EASING.decelerate,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [
    student,
    profileHeaderAnim,
    profileHeaderTranslate,
    contactCardAnim,
    contactCardTranslate,
    progressCardAnim,
    progressCardTranslate,
    tabsAnim,
    contentAnim,
  ]);

  // Handle tab change with animation
  const handleTabChange = useCallback((tab: ProfileTab) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveTab(tab);
  }, []);

  // Handle call student
  const handleCallStudent = useCallback(async () => {
    if (!student) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      t("instructor.students.callConfirm", { name: student.name, phone: student.phone }),
      "",
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("common.call"),
          onPress: async () => {
            const phoneUrl = `tel:${student.phone.replace(/[^0-9+]/g, "")}`;
            const canOpen = await Linking.canOpenURL(phoneUrl);
            if (canOpen) {
              await Linking.openURL(phoneUrl);
            } else {
              Alert.alert(t("instructor.students.phoneAppNotFound"));
            }
          },
        },
      ]
    );
  }, [student, t]);

  // Handle message student
  const handleMessageStudent = useCallback(async () => {
    if (!student) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(t("instructor.students.messageConfirm", { name: student.name }), "", [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("instructor.students.sendMessage"),
        onPress: async () => {
          const smsUrl = `sms:${student.phone.replace(/[^0-9+]/g, "")}`;
          const canOpen = await Linking.canOpenURL(smsUrl);
          if (canOpen) {
            await Linking.openURL(smsUrl);
          } else {
            Alert.alert(t("instructor.students.messageAppNotFound"));
          }
        },
      },
    ]);
  }, [student, t]);

  if (!student) {
    return (
      <SafeAreaView style={styles.container}>
        <ScreenHeader title={t("instructor.students.studentProfile")} />
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>{t("instructor.students.studentNotFound")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const tabs: { key: ProfileTab; labelKey: string }[] = [
    { key: "lessons", labelKey: "instructor.students.lessonHistory" },
    { key: "documents", labelKey: "instructor.students.documents" },
    { key: "notes", labelKey: "instructor.students.notes" },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScreenHeader
        title=""
        rightAction={
          <Pressable style={styles.moreButton}>
            <MoreHorizontal size={20} color={colors.text} />
          </Pressable>
        }
        includeSafeArea={false}
      />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <Animated.View
          style={[
            styles.profileHeader,
            {
              opacity: profileHeaderAnim,
              transform: [{ translateY: profileHeaderTranslate }],
            },
          ]}
        >
          <Avatar source={student.image} name={student.name} size="3xl" />
          <Text style={styles.studentName}>{student.name}</Text>

          {/* Contact Buttons */}
          <View style={styles.contactButtons}>
            <Pressable
              style={({ pressed }) => [
                styles.contactButton,
                pressed && styles.contactButtonPressed,
              ]}
              onPress={handleCallStudent}
            >
              <View style={[styles.contactButtonIcon, { backgroundColor: colors.success + "15" }]}>
                <Phone size={20} color={colors.success} />
              </View>
              <Text style={styles.contactButtonLabel}>{t("common.call")}</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.contactButton,
                pressed && styles.contactButtonPressed,
              ]}
              onPress={handleMessageStudent}
            >
              <View style={[styles.contactButtonIcon, { backgroundColor: colors.primary + "15" }]}>
                <MessageCircle size={20} color={colors.primary} />
              </View>
              <Text style={styles.contactButtonLabel}>{t("common.message")}</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Contact Info Card */}
        <Animated.View
          style={[
            styles.contactCard,
            {
              opacity: contactCardAnim,
              transform: [{ translateY: contactCardTranslate }],
            },
          ]}
        >
          <View style={styles.contactRow}>
            <View style={styles.contactIconContainer}>
              <Phone size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>{t("instructor.profile.phone")}</Text>
              <Text style={styles.contactText}>{student.phone}</Text>
            </View>
          </View>
          <View style={styles.contactDivider} />
          <View style={styles.contactRow}>
            <View style={styles.contactIconContainer}>
              <Mail size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>{t("instructor.profile.email")}</Text>
              <Text style={styles.contactText}>{student.email}</Text>
            </View>
          </View>
          <View style={styles.contactDivider} />
          <View style={styles.contactRow}>
            <View style={styles.contactIconContainer}>
              <Calendar size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>{t("instructor.students.enrolled")}</Text>
              <Text style={styles.contactText}>{student.enrolledDate}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Progress Card */}
        <Animated.View
          style={[
            styles.progressCard,
            {
              opacity: progressCardAnim,
              transform: [{ translateY: progressCardTranslate }],
            },
          ]}
        >
          <Text style={styles.progressCardTitle}>{t("instructor.students.courseProgress")}</Text>

          <View style={styles.progressContent}>
            {/* Circular Progress */}
            <View style={styles.circularProgressContainer}>
              <CircularProgress
                progress={progressPercentage}
                size={100}
                strokeWidth={10}
                progressColor={colors.primary}
                backgroundColor={colors.border}
              />
              <View style={styles.progressTextOverlay}>
                <Text style={styles.progressPercentage}>{progressPercentage}%</Text>
              </View>
            </View>

            {/* Progress Details */}
            <View style={styles.progressDetails}>
              <Text style={styles.progressHours}>
                <Text style={styles.progressHoursLarge}>{student.progress}</Text>{" "}
                {t("instructor.students.ofHours", { total: student.totalHours })}
              </Text>
              <Text style={styles.progressRemaining}>
                {remainingHours} {t("instructor.students.hoursRemaining")}
              </Text>
              <View style={styles.nextLessonInfo}>
                <Calendar size={14} color={colors.textSecondary} />
                <Text style={styles.nextLessonText}>
                  {t("instructor.students.nextLesson")}: {student.nextLessonDate},{" "}
                  {student.nextLessonTime}
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Tabs */}
        <Animated.View style={[styles.tabsWrapper, { opacity: tabsAnim }]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsContainer}
          >
            {tabs.map((tab) => (
              <Pressable
                key={tab.key}
                style={[styles.tab, activeTab === tab.key && styles.tabActive]}
                onPress={() => handleTabChange(tab.key)}
              >
                <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
                  {t(tab.labelKey)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Tab Content */}
        <Animated.View style={{ opacity: contentAnim }}>
          {activeTab === "lessons" && (
            <View style={styles.lessonsContainer}>
              {student.lessons.length === 0 ? (
                <View style={styles.emptyLessons}>
                  <Text style={styles.emptyLessonsText}>
                    {t("instructor.students.noLessonsYet")}
                  </Text>
                </View>
              ) : (
                student.lessons.map((lesson) => (
                  <View key={lesson.id} style={styles.lessonItem}>
                    {/* Timeline indicator */}
                    <View style={styles.timelineContainer}>
                      <View
                        style={[
                          styles.timelineIcon,
                          lesson.status === "completed"
                            ? styles.timelineIconCompleted
                            : styles.timelineIconUpcoming,
                        ]}
                      >
                        {lesson.status === "completed" ? (
                          <CheckCircle size={20} color={colors.success} />
                        ) : (
                          <Calendar size={20} color={colors.warning} />
                        )}
                      </View>
                      <View style={styles.timelineLine} />
                    </View>

                    {/* Lesson Content */}
                    <View style={styles.lessonContent}>
                      <View style={styles.lessonHeader}>
                        <Text style={styles.lessonTitle}>{lesson.title}</Text>
                        <Text
                          style={[
                            styles.lessonStatus,
                            lesson.status === "completed"
                              ? styles.lessonStatusCompleted
                              : styles.lessonStatusUpcoming,
                          ]}
                        >
                          {lesson.status === "completed"
                            ? t("instructor.students.completed")
                            : t("instructor.students.upcoming")}
                        </Text>
                      </View>

                      <View style={styles.lessonMeta}>
                        <Text style={styles.lessonDate}>
                          {lesson.date} • {lesson.time}
                        </Text>
                      </View>

                      <View style={styles.lessonDuration}>
                        <Clock size={14} color={colors.textSecondary} />
                        <Text style={styles.lessonDurationText}>
                          {t("instructor.students.duration")}: {lesson.duration}
                        </Text>
                      </View>

                      {lesson.notes && (
                        <View style={styles.lessonNotes}>
                          <Text style={styles.lessonNotesLabel}>
                            {t("instructor.students.instructorNotes")}:
                          </Text>
                          <Text style={styles.lessonNotesText}>{lesson.notes}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === "documents" && (
            <View style={styles.documentsContainer}>
              <Text style={styles.comingSoonText}>
                {t("instructor.students.documentsComingSoon")}
              </Text>
            </View>
          )}

          {activeTab === "notes" && (
            <View style={styles.notesContainer}>
              <Text style={styles.comingSoonText}>{t("instructor.students.notesComingSoon")}</Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {/* Bottom Action Button */}
      <View style={styles.bottomAction}>
        <Button
          title={t("instructor.students.planNewLesson")}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            // TODO: Navigate to lesson planning
          }}
          fullWidth
          leftIcon={<Calendar size={18} color="#FFFFFF" />}
        />
      </View>
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  moreButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  // Not Found
  notFoundContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  notFoundText: {
    fontSize: 16,
    color: colors.textSecondary,
  },

  // Profile Header
  profileHeader: {
    alignItems: "center",
    paddingVertical: 16,
  },
  studentName: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    marginTop: 12,
  },
  contactButtons: {
    flexDirection: "row",
    gap: 24,
    marginTop: 16,
  },
  contactButton: {
    alignItems: "center",
    gap: 6,
  },
  contactButtonPressed: {
    opacity: 0.7,
  },
  contactButtonIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  contactButtonLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.text,
  },

  // Contact Card
  contactCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 6,
  },
  contactIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary + "12",
    alignItems: "center",
    justifyContent: "center",
  },
  contactInfo: {
    flex: 1,
  },
  contactDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
    marginLeft: 54,
  },
  contactLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  contactText: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "500",
  },

  // Progress Card
  progressCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  progressCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  progressContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
  },
  circularProgressContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  progressTextOverlay: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  progressPercentage: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  progressDetails: {
    flex: 1,
  },
  progressHours: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  progressHoursLarge: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.text,
  },
  progressRemaining: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  nextLessonInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    backgroundColor: colors.background,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  nextLessonText: {
    fontSize: 12,
    color: colors.textSecondary,
  },

  // Tabs
  tabsWrapper: {
    marginTop: 24,
  },
  tabsContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  tabActive: {
    backgroundColor: colors.primaryNavy,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  tabTextActive: {
    color: "#FFFFFF",
  },

  // Lessons Container
  lessonsContainer: {
    paddingHorizontal: 16,
  },
  emptyLessons: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyLessonsText: {
    fontSize: 15,
    color: colors.textSecondary,
  },

  // Lesson Item
  lessonItem: {
    flexDirection: "row",
    marginBottom: 16,
  },
  timelineContainer: {
    alignItems: "center",
    marginRight: 12,
  },
  timelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineIconCompleted: {
    backgroundColor: colors.success + "20",
  },
  timelineIconUpcoming: {
    backgroundColor: colors.warning + "20",
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: colors.border,
    marginTop: 4,
  },
  lessonContent: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  lessonHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  lessonTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  lessonStatus: {
    fontSize: 12,
    fontWeight: "500",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  lessonStatusCompleted: {
    backgroundColor: colors.success + "20",
    color: colors.success,
  },
  lessonStatusUpcoming: {
    backgroundColor: colors.warning + "20",
    color: colors.warning,
  },
  lessonMeta: {
    marginBottom: 8,
  },
  lessonDate: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  lessonDuration: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  lessonDurationText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  lessonNotes: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 12,
  },
  lessonNotesLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 4,
  },
  lessonNotesText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 20,
  },

  // Documents & Notes (Coming Soon)
  documentsContainer: {
    paddingHorizontal: 16,
    paddingVertical: 32,
    alignItems: "center",
  },
  notesContainer: {
    paddingHorizontal: 16,
    paddingVertical: 32,
    alignItems: "center",
  },
  comingSoonText: {
    fontSize: 15,
    color: colors.textSecondary,
  },

  // Bottom Action
  bottomAction: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
}));
