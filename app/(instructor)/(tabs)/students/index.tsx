/**
 * Instructor Students Screen
 * List of all students with search, filter tabs, and progress overview
 * Features: Smooth animations, skeleton loading, haptic feedback
 */

import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  TextInput,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
  Linking,
} from "react-native";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { router } from "expo-router";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Search, Calendar, Phone, MessageSquare, Plus } from "lucide-react-native";

import { useTranslation } from "@/i18n";
import { useInstructorProfile, useInstructorStudents, useMobileRestrictions } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { Avatar, ProgressBar, Skeleton, SkeletonAvatar, SkeletonText } from "@/components/ui";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import type { InstructorStudent } from "@/api/instructor.api";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Student status from backend
type StudentStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "QUIT"
  | "TRANSFERRED_OUT"
  | "TRANSFERRED_IN"
  | "COMPLETED"
  | "SUSPENDED"
  | "ARCHIVED";

// Student filter types
type StudentFilter = "all" | "active" | "completed" | "inactive";

// Helper interface for display student data
interface DisplayStudent {
  id: string;
  name: string;
  image: string | null;
  nextLesson: string;
  progress: number;
  totalHours: number;
  status: StudentStatus;
  phone: string;
  email: string;
}

// Filter tabs configuration
const FILTER_TABS: { key: StudentFilter; labelKey: string }[] = [
  { key: "all", labelKey: "instructor.students.allStudents" },
  { key: "active", labelKey: "instructor.students.active" },
  { key: "completed", labelKey: "instructor.students.courseCompleted" },
  { key: "inactive", labelKey: "instructor.students.inactive" },
];

// Map student status to display info
const getStatusInfo = (
  status: StudentStatus,
  t: (key: string) => string,
  colors: {
    success: string;
    warning: string;
    error: string;
    textSecondary: string;
    primary: string;
  }
): { label: string; color: string; bgColor: string } => {
  switch (status) {
    case "ACTIVE":
      return {
        label: t("instructor.students.statusActive"),
        color: colors.success,
        bgColor: colors.success + "15",
      };
    case "COMPLETED":
      return {
        label: t("instructor.students.statusCompleted"),
        color: colors.primary,
        bgColor: colors.primary + "15",
      };
    case "INACTIVE":
      return {
        label: t("instructor.students.statusInactive"),
        color: colors.warning,
        bgColor: colors.warning + "15",
      };
    case "SUSPENDED":
      return {
        label: t("instructor.students.statusSuspended"),
        color: colors.error,
        bgColor: colors.error + "15",
      };
    case "QUIT":
      return {
        label: t("instructor.students.statusQuit"),
        color: colors.textSecondary,
        bgColor: colors.textSecondary + "15",
      };
    case "TRANSFERRED_OUT":
      return {
        label: t("instructor.students.statusTransferredOut"),
        color: colors.textSecondary,
        bgColor: colors.textSecondary + "15",
      };
    case "TRANSFERRED_IN":
      return {
        label: t("instructor.students.statusTransferredIn"),
        color: colors.success,
        bgColor: colors.success + "15",
      };
    case "ARCHIVED":
      return {
        label: t("instructor.students.statusArchived"),
        color: colors.textSecondary,
        bgColor: colors.textSecondary + "15",
      };
    default:
      return {
        label: status,
        color: colors.textSecondary,
        bgColor: colors.textSecondary + "15",
      };
  }
};

/**
 * Student Card Skeleton Component
 */
function StudentCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.studentCard}>
      <View style={styles.studentInfoRow}>
        <SkeletonAvatar size={48} />
        <View style={styles.studentDetails}>
          <SkeletonText width={140} height={16} style={{ marginBottom: 8 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Skeleton width={14} height={14} borderRadius={4} />
            <SkeletonText width={120} height={13} />
          </View>
        </View>
      </View>
      <View style={styles.progressSection}>
        <View style={styles.progressHeader}>
          <SkeletonText width={60} height={13} />
          <SkeletonText width={80} height={13} />
        </View>
        <Skeleton width="100%" height={6} borderRadius={3} />
      </View>
      <View style={styles.actionButtons}>
        <Skeleton width="48%" height={44} borderRadius={10} />
        <Skeleton width="48%" height={44} borderRadius={10} />
      </View>
    </View>
  );
}

/**
 * Animated Student Card Component
 */
function AnimatedStudentCard({
  student,
  index,
  onCall,
  onMessage,
  onPress,
  showContactActions = true,
}: {
  student: DisplayStudent;
  index: number;
  onCall: () => void;
  onMessage: () => void;
  onPress: () => void;
  showContactActions?: boolean;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Staggered entrance animation
    const delay = index * STAGGER_DELAY;

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: ANIMATION_DURATION.entrance,
        delay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
      Animated.timing(translateYAnim, {
        toValue: 0,
        duration: ANIMATION_DURATION.entrance,
        delay,
        easing: ANIMATION_EASING.decelerate,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, translateYAnim, index]);

  const handlePressIn = () => {
    Animated.timing(scaleAnim, {
      toValue: 0.98,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.studentCard,
        {
          opacity: fadeAnim,
          transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        {/* Student Info Row */}
        <View style={styles.studentInfoRow}>
          <Avatar source={student.image} name={student.name} size="lg" />
          <View style={styles.studentDetails}>
            <View style={styles.nameStatusRow}>
              <Text style={styles.studentName} numberOfLines={1}>
                {student.name}
              </Text>
              {/* Status Badge */}
              {(() => {
                const statusInfo = getStatusInfo(student.status, t, colors);
                return (
                  <View style={[styles.statusBadge, { backgroundColor: statusInfo.bgColor }]}>
                    <Text style={[styles.statusBadgeText, { color: statusInfo.color }]}>
                      {statusInfo.label}
                    </Text>
                  </View>
                );
              })()}
            </View>
            <View style={styles.nextLessonRow}>
              <Calendar size={14} color={colors.textSecondary} />
              <Text style={styles.nextLessonText}>
                {t("instructor.students.nextLabel")}: {student.nextLesson}
              </Text>
            </View>
          </View>
        </View>

        {/* Progress Section */}
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>{t("instructor.students.progress")}</Text>
            <Text style={styles.progressValue}>
              {student.progress}/{student.totalHours} {t("instructor.students.hours")}
            </Text>
          </View>
          <ProgressBar
            progress={(student.progress / student.totalHours) * 100}
            variant={student.progress >= student.totalHours ? "success" : "primary"}
            size="sm"
          />
        </View>

        {/* Action Buttons - 50% width each (hidden when contacts restricted) */}
        {showContactActions && (
          <View style={styles.actionButtons}>
            <Pressable
              style={styles.actionButton}
              onPress={(e) => {
                e.stopPropagation();
                onCall();
              }}
            >
              <Phone size={16} color={colors.primary} />
              <Text style={styles.actionButtonText}>{t("instructor.students.call")}</Text>
            </Pressable>

            <Pressable
              style={[styles.actionButton, styles.actionButtonFilled]}
              onPress={(e) => {
                e.stopPropagation();
                onMessage();
              }}
            >
              <MessageSquare size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonTextFilled}>{t("instructor.students.message")}</Text>
            </Pressable>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function StudentsScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const { profile, fullName } = useInstructorProfile();
  const insets = useSafeAreaInsets();

  // Mobile restrictions
  const { canSeeStudentContacts } = useMobileRestrictions();

  // Feedback hooks
  const { showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Use real API data
  const { students: rawStudents, isLoading: isStudentsLoading, refetch } = useInstructorStudents();

  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<StudentFilter>("all");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Transform API students to display format
  const students: DisplayStudent[] = useMemo(() => {
    return rawStudents.map((student: InstructorStudent) => {
      // Get next lesson date formatted
      let nextLesson = t("instructor.students.noNextLesson");
      if (student.next_appointment) {
        const date = new Date(student.next_appointment.start);
        nextLesson = date.toLocaleDateString("de-DE", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        });
      }

      // Calculate progress
      const completedHours = student.completed_hours ?? 0;
      const totalHours = student.total_hours ?? 40;

      // Use actual status from backend, default to ACTIVE if not set
      const status = (student.status as StudentStatus) || "ACTIVE";

      return {
        id: student.id,
        name: `${student.first_name} ${student.last_name}`,
        image: student.image?.url || null,
        nextLesson,
        progress: completedHours,
        totalHours,
        status,
        phone: student.telephone || "",
        email: student.email,
      };
    });
  }, [rawStudents, t]);

  // Animation values for search bar
  const searchShadowAnim = useRef(new Animated.Value(0)).current;
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const filterFadeAnim = useRef(new Animated.Value(0)).current;

  // Entry animations
  useEffect(() => {
    // Header entrance animation
    Animated.timing(headerFadeAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }).start();

    // Filter tabs entrance animation (delayed)
    Animated.timing(filterFadeAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.entrance,
      delay: 100,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }).start();
  }, [headerFadeAnim, filterFadeAnim]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  // Handle search focus with shadow animation
  const handleSearchFocus = useCallback(() => {
    setIsSearchFocused(true);
    Animated.timing(searchShadowAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.fast,
      easing: ANIMATION_EASING.standard,
      useNativeDriver: false,
    }).start();
  }, [searchShadowAnim]);

  const handleSearchBlur = useCallback(() => {
    setIsSearchFocused(false);
    Animated.timing(searchShadowAnim, {
      toValue: 0,
      duration: ANIMATION_DURATION.fast,
      easing: ANIMATION_EASING.standard,
      useNativeDriver: false,
    }).start();
  }, [searchShadowAnim]);

  // Handle filter change with layout animation
  const handleFilterChange = useCallback((filter: StudentFilter) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveFilter(filter);
  }, []);

  // Filter students based on search and filter
  const filteredStudents = useMemo(() => {
    let result = students;

    // Apply status filter - map filter key to backend statuses
    if (activeFilter !== "all") {
      switch (activeFilter) {
        case "active":
          // Active includes ACTIVE and TRANSFERRED_IN (students currently training)
          result = result.filter((s) => s.status === "ACTIVE" || s.status === "TRANSFERRED_IN");
          break;
        case "completed":
          // Completed students
          result = result.filter((s) => s.status === "COMPLETED");
          break;
        case "inactive":
          // Inactive includes INACTIVE, QUIT, SUSPENDED, TRANSFERRED_OUT, ARCHIVED
          result = result.filter((s) =>
            ["INACTIVE", "QUIT", "SUSPENDED", "TRANSFERRED_OUT", "ARCHIVED"].includes(s.status)
          );
          break;
      }
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter((s) => s.name.toLowerCase().includes(query));
    }

    return result;
  }, [students, activeFilter, searchQuery]);

  // Handle call with confirmation
  const handleCall = useCallback(
    async (student: DisplayStudent) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const confirmed = await confirm({
        type: "info",
        title: t("instructor.students.call"),
        message: t("instructor.students.callConfirm", { name: student.name, phone: student.phone }),
        confirmText: t("instructor.students.call"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        const phoneUrl = `tel:${student.phone}`;
        const canOpen = await Linking.canOpenURL(phoneUrl);
        if (canOpen) {
          await Linking.openURL(phoneUrl);
        } else {
          showError({
            title: t("errors.generic"),
            message: t("instructor.students.phoneAppNotFound"),
          });
        }
      }
    },
    [t, confirm, showError]
  );

  // Handle message with SMS
  const handleMessage = useCallback(
    async (student: DisplayStudent) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const confirmed = await confirm({
        type: "info",
        title: t("instructor.students.message"),
        message: t("instructor.students.messageConfirm", { name: student.name }),
        confirmText: t("instructor.students.sendMessage"),
        cancelText: t("common.cancel"),
      });

      if (confirmed) {
        const smsUrl = `sms:${student.phone}`;
        const canOpen = await Linking.canOpenURL(smsUrl);
        if (canOpen) {
          await Linking.openURL(smsUrl);
        } else {
          showError({
            title: t("errors.generic"),
            message: t("instructor.students.messageAppNotFound"),
          });
        }
      }
    },
    [t, confirm, showError]
  );

  // Handle view with haptic feedback
  const handleView = useCallback((studentId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push(`/(instructor)/(tabs)/students/${studentId}`);
  }, []);

  // Interpolate search shadow
  const searchShadowOpacity = searchShadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.08, 0.2],
  });

  const searchShadowRadius = searchShadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 16],
  });

  const searchBorderColor = searchShadowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, colors.primary],
  });

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      {/* Header */}
      <Animated.View
        style={[styles.header, { opacity: headerFadeAnim, paddingTop: insets.top + 8 }]}
      >
        <View>
          <Text style={styles.appTitle}>BA Fahrschule</Text>
          <Text style={styles.subtitle}>{t("instructor.students.manageStudents")}</Text>
        </View>
        <Pressable onPress={() => router.push("/(instructor)/profile")}>
          <View style={styles.avatarContainer}>
            <Avatar source={profile?.image?.url} name={fullName} size="lg" />
            <View style={styles.onlineIndicator} />
          </View>
        </Pressable>
      </Animated.View>

      {/* Search Bar with animated shadow */}
      <Animated.View
        style={[
          styles.searchContainer,
          {
            shadowOpacity: searchShadowOpacity,
            shadowRadius: searchShadowRadius,
            borderColor: searchBorderColor,
            borderWidth: 1,
          },
        ]}
      >
        <Search size={20} color={isSearchFocused ? colors.primary : colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder={t("instructor.students.searchPlaceholder")}
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
        />
      </Animated.View>

      {/* Filter Tabs */}
      <Animated.View style={{ opacity: filterFadeAnim }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterTabs}
        >
          {FILTER_TABS.map((tab) => (
            <Pressable
              key={tab.key}
              style={[styles.filterTab, activeFilter === tab.key && styles.filterTabActive]}
              onPress={() => handleFilterChange(tab.key)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  activeFilter === tab.key && styles.filterTabTextActive,
                ]}
              >
                {t(tab.labelKey)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Animated.View>

      {/* Students List */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="transparent" />
        }
      >
        {isStudentsLoading || refreshing ? (
          // Skeleton loading state (initial load and pull-to-refresh)
          <>
            <StudentCardSkeleton />
            <StudentCardSkeleton />
            <StudentCardSkeleton />
          </>
        ) : filteredStudents.length === 0 ? (
          <Animated.View style={[styles.emptyState, { opacity: headerFadeAnim }]}>
            <Text style={styles.emptyStateText}>{t("instructor.students.noStudents")}</Text>
          </Animated.View>
        ) : (
          filteredStudents.map((student, index) => (
            <AnimatedStudentCard
              key={student.id}
              student={student}
              index={index}
              onCall={() => handleCall(student)}
              onMessage={() => handleMessage(student)}
              onPress={() => handleView(student.id)}
              showContactActions={canSeeStudentContacts}
            />
          ))
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 80 }]}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push("/(instructor)/add-student");
        }}
      >
        <Plus size={24} color="#FFFFFF" />
      </Pressable>

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </SafeAreaView>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  appTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  avatarContainer: {
    position: "relative",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#2ECC71",
    borderWidth: 2,
    borderColor: colors.background,
  },

  // Search
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 16,
    marginBottom: 16,
    gap: 12,
    // Base shadow
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },

  // Filter Tabs
  filterTabs: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  filterTab: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.surface,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTabActive: {
    backgroundColor: colors.primaryNavy,
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  filterTabTextActive: {
    color: "#FFFFFF",
  },

  // Scroll Content
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
    gap: 16,
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.textSecondary,
  },

  // Student Card
  studentCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  studentInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  studentDetails: {
    flex: 1,
    marginLeft: 12,
  },
  nameStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
    gap: 8,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: "600",
  },
  nextLessonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  nextLessonText: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  // Progress Section
  progressSection: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  progressValue: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.text,
  },

  // Action Buttons
  actionButtons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.primary + "15",
    gap: 6,
  },
  actionButtonFilled: {
    backgroundColor: colors.success,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  actionButtonTextFilled: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },

  // FAB
  fab: {
    position: "absolute",
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
}));
