/**
 * Add Student Screen
 * Allows instructors to search for and request students to assign to themselves.
 *
 * Features:
 * - Debounced search with animated search bar
 * - Student cards with status indicators
 * - Bottom sheet for reason selection
 * - Haptic feedback on interactions
 * - Smooth entrance animations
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
  ActivityIndicator,
} from "react-native";
import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  Search,
  ChevronLeft,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  UserPlus,
  X,
} from "lucide-react-native";

import { useTranslation } from "@/i18n";
import {
  useAvailableStudents,
  useStudentRequestMutations,
} from "@/hooks/useInstructorStudentRequests";
import { Avatar, Skeleton, SkeletonAvatar, SkeletonText } from "@/components/ui";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { createThemedStyles, useStyles } from "@/styles";
import {
  ANIMATION_DURATION,
  STAGGER_DELAY,
  ANIMATION_EASING,
  createEntranceAnimation,
} from "@/utils/animations";
import type { AvailableStudent, StudentRequestReason } from "@/api/student-request.api";
import { useFeedback } from "@/hooks/useFeedback";
import { useMobileRestrictions } from "@/hooks";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ============================================================================
// Constants
// ============================================================================

/** Debounce delay for search input in milliseconds */
const SEARCH_DEBOUNCE_MS = 300;

/** Spring animation config for layout transitions */
const SPRING_ANIMATION_CONFIG = {
  duration: 350,
  create: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  update: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
  delete: { type: LayoutAnimation.Types.spring, springDamping: 0.8 },
};

/** Filter options for student assignment status */
type StudentFilter = "all" | "assigned" | "unassigned";

const FILTER_OPTIONS: readonly { key: StudentFilter; labelKey: string }[] = [
  { key: "all", labelKey: "filterAll" },
  { key: "assigned", labelKey: "filterAssigned" },
  { key: "unassigned", labelKey: "filterUnassigned" },
] as const;

/** Available reasons for requesting a student */
const REASON_OPTIONS: readonly StudentRequestReason[] = [
  "SCHEDULE_CONFLICT",
  "STUDENT_PREFERENCE",
  "LANGUAGE_BARRIER",
  "TEACHING_STYLE",
  "LOCATION_PROXIMITY",
  "AVAILABILITY",
  "SPECIALIZATION",
  "OTHER",
] as const;

// ============================================================================
// Types
// ============================================================================

interface StudentCardProps {
  student: AvailableStudent;
  index: number;
  onRequest: (student: AvailableStudent) => void;
}

interface ReasonSelectionSheetProps {
  visible: boolean;
  onClose: () => void;
  selectedStudent: AvailableStudent | null;
  onSubmit: (reason: StudentRequestReason, reasonText?: string) => void;
  isSubmitting: boolean;
  showWarning: (options: { title: string; message: string }) => void;
}

// ============================================================================
// Components
// ============================================================================

/**
 * Skeleton placeholder for student cards during loading
 */
function StudentCardSkeleton() {
  const styles = useScreenStyles();

  return (
    <View style={styles.studentCard}>
      <View style={styles.studentInfoRow}>
        <SkeletonAvatar size={48} />
        <View style={styles.studentDetails}>
          <SkeletonText width={140} height={16} style={{ marginBottom: 8 }} />
          <SkeletonText width={180} height={13} />
        </View>
      </View>
      <Skeleton width={120} height={32} borderRadius={16} style={{ marginTop: 8 }} />
    </View>
  );
}

/**
 * Animated student card with entrance animation and press feedback
 */
function AnimatedStudentCard({ student, index, onRequest }: StudentCardProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Run staggered entrance animation
  useEffect(() => {
    const delay = index * STAGGER_DELAY;
    createEntranceAnimation(fadeAnim, translateYAnim, delay, ANIMATION_DURATION.entrance).start();
  }, [fadeAnim, translateYAnim, index]);

  // Press animation handlers
  const handlePressIn = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: 0.98,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.instant,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onRequest(student);
  }, [onRequest, student]);

  // Derived values
  const fullName = useMemo(
    () => `${student.first_name} ${student.last_name}`,
    [student.first_name, student.last_name]
  );
  const hasCurrentInstructor = Boolean(student.current_instructor);
  const hasOwnPendingRequest = student.has_own_pending_request ?? false;
  const hasOtherPendingRequest = student.has_other_pending_request ?? false;
  // Disable card only if there's a pending request (own or other)
  const isDisabled = hasOwnPendingRequest || hasOtherPendingRequest;

  // Render status badge based on student state
  const renderStatusBadge = () => {
    // Show own pending request status first
    if (hasOwnPendingRequest) {
      return (
        <View style={[styles.statusBadge, styles.statusBadgeWarning]}>
          <Clock size={14} color={colors.warning} />
          <Text style={styles.statusBadgeTextWarning}>
            {t("instructor.studentRequests.ownPendingRequest")}
          </Text>
        </View>
      );
    }

    // Show other instructor's pending request
    if (hasOtherPendingRequest) {
      return (
        <View style={[styles.statusBadge, styles.statusBadgeWarning]}>
          <Clock size={14} color={colors.warning} />
          <Text style={styles.statusBadgeTextWarning}>
            {t("instructor.studentRequests.pendingRequest")}
          </Text>
        </View>
      );
    }

    if (hasCurrentInstructor) {
      return (
        <View style={[styles.statusBadge, styles.statusBadgeInfo]}>
          <User size={14} color={colors.info} />
          <Text style={styles.statusBadgeTextInfo}>
            {t("instructor.studentRequests.currentInstructor")}:{" "}
            {student.current_instructor?.first_name} {student.current_instructor?.last_name}
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.statusBadge, styles.statusBadgeSuccess]}>
        <CheckCircle size={14} color={colors.success} />
        <Text style={styles.statusBadgeTextSuccess}>
          {t("instructor.studentRequests.unassigned")}
        </Text>
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        styles.studentCard,
        isDisabled && styles.studentCardDisabled,
        {
          opacity: fadeAnim,
          transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={isDisabled}
      >
        {/* Student Info Row */}
        <View style={styles.studentInfoRow}>
          <Avatar source={student.image?.url} name={fullName} size="lg" />
          <View style={styles.studentDetails}>
            <Text style={styles.studentName}>{fullName}</Text>
            <Text style={styles.studentEmail} numberOfLines={1}>
              {student.email}
            </Text>
            <Text style={styles.studentId}>ID: {student.id}</Text>
          </View>
        </View>

        {/* Status Badge */}
        <View style={styles.statusRow}>{renderStatusBadge()}</View>

        {/* Classes */}
        {student.classes && student.classes.length > 0 && (
          <View style={styles.classesRow}>
            {student.classes.map((cls) => (
              <View key={cls.id} style={styles.classChip}>
                <Text style={styles.classChipText}>{cls.name}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Own pending request warning */}
        {hasOwnPendingRequest && (
          <View style={styles.warningBox}>
            <AlertCircle size={16} color={colors.warning} />
            <Text style={styles.warningText}>
              {t("instructor.studentRequests.youAlreadyRequested")}
            </Text>
          </View>
        )}

        {/* Other instructor pending request warning */}
        {hasOtherPendingRequest && (
          <View style={styles.warningBox}>
            <AlertCircle size={16} color={colors.warning} />
            <Text style={styles.warningText}>
              {t("instructor.studentRequests.anotherInstructorRequested")}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Bottom sheet for selecting request reason and optional notes
 */
function ReasonSelectionSheet({
  visible,
  onClose,
  selectedStudent,
  onSubmit,
  isSubmitting,
  showWarning,
}: ReasonSelectionSheetProps) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  const [selectedReason, setSelectedReason] = useState<StudentRequestReason | null>(null);
  const [reasonText, setReasonText] = useState("");

  // Reset form when sheet opens
  useEffect(() => {
    if (visible) {
      setSelectedReason(null);
      setReasonText("");
    }
  }, [visible]);

  const handleReasonSelect = useCallback((reason: StudentRequestReason) => {
    Haptics.selectionAsync();
    LayoutAnimation.configureNext(SPRING_ANIMATION_CONFIG);
    setSelectedReason(reason);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!selectedReason) {
      showWarning({
        title: t("instructor.studentRequests.reasonRequired"),
        message: t("instructor.studentRequests.selectReason"),
      });
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onSubmit(selectedReason, reasonText.trim() || undefined);
  }, [selectedReason, reasonText, onSubmit, t, showWarning]);

  // Don't render if no student selected
  if (!selectedStudent) return null;

  const fullName = `${selectedStudent.first_name} ${selectedStudent.last_name}`;
  const isSubmitDisabled = !selectedReason || isSubmitting;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t("instructor.studentRequests.requestStudent")}
      footer={
        <Pressable
          style={[styles.submitButton, isSubmitDisabled && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitDisabled}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <>
              <UserPlus size={20} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>
                {t("instructor.studentRequests.submitRequest")}
              </Text>
            </>
          )}
        </Pressable>
      }
    >
      {/* Selected Student Preview */}
      <View style={styles.selectedStudentCard}>
        <Avatar source={selectedStudent.image?.url} name={fullName} size="md" />
        <View style={styles.selectedStudentInfo}>
          <Text style={styles.selectedStudentName}>{fullName}</Text>
          <Text style={styles.selectedStudentEmail}>{selectedStudent.email}</Text>
        </View>
      </View>

      {/* Reason Selection */}
      <Text style={styles.sectionTitle}>{t("instructor.studentRequests.selectReason")}</Text>
      <View style={styles.reasonsGrid}>
        {REASON_OPTIONS.map((reason) => {
          const isSelected = selectedReason === reason;
          return (
            <Pressable
              key={reason}
              style={[styles.reasonChip, isSelected && styles.reasonChipSelected]}
              onPress={() => handleReasonSelect(reason)}
            >
              <Text style={[styles.reasonChipText, isSelected && styles.reasonChipTextSelected]}>
                {t(`instructor.studentRequests.reasons.${reason}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Additional Notes (only shown for OTHER reason) */}
      {selectedReason === "OTHER" && (
        <View style={styles.notesContainer}>
          <Text style={styles.notesLabel}>{t("instructor.studentRequests.additionalNotes")}</Text>
          <TextInput
            style={styles.notesInput}
            placeholder={t("instructor.studentRequests.notesPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            value={reasonText}
            onChangeText={setReasonText}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
      )}
    </BottomSheet>
  );
}

// ============================================================================
// Main Screen Component
// ============================================================================

export default function AddStudentScreen() {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Mobile restrictions
  const { lessonManagementMode } = useMobileRestrictions();
  const isReadOnly = lessonManagementMode === "READ_ONLY";

  // Feedback hook
  const { showSuccess, showError, showWarning, FeedbackModalComponent } = useFeedback();

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  // Filter state
  const [activeFilter, setActiveFilter] = useState<StudentFilter>("all");

  // Sheet state
  const [selectedStudent, setSelectedStudent] = useState<AvailableStudent | null>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);

  // Refresh state
  const [refreshing, setRefreshing] = useState(false);

  // Data hooks
  const { students, isLoading, isFetching, refetch } = useAvailableStudents({
    search: debouncedSearch || undefined,
  });
  const { create, isCreating } = useStudentRequestMutations();

  // Filter students based on assignment status
  const filteredStudents = useMemo(() => {
    if (activeFilter === "all") {
      return students;
    }
    if (activeFilter === "assigned") {
      return students.filter((student) => Boolean(student.current_instructor));
    }
    // unassigned
    return students.filter((student) => !student.current_instructor);
  }, [students, activeFilter]);

  // Animation values
  const searchShadowAnim = useRef(new Animated.Value(0)).current;
  const headerFadeAnim = useRef(new Animated.Value(0)).current;

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Entry animation for header
  useEffect(() => {
    Animated.timing(headerFadeAnim, {
      toValue: 1,
      duration: ANIMATION_DURATION.entrance,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }).start();
  }, [headerFadeAnim]);

  // Memoized interpolations for search bar animations
  const searchAnimatedStyles = useMemo(() => {
    const shadowOpacity = searchShadowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0.08, 0.2],
    });

    const shadowRadius = searchShadowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [4, 16],
    });

    const borderColor = searchShadowAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [colors.border, colors.primary],
    });

    return { shadowOpacity, shadowRadius, borderColor };
  }, [searchShadowAnim, colors.border, colors.primary]);

  // Handlers
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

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

  const handleBack = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
  }, []);

  const handleFilterChange = useCallback((filter: StudentFilter) => {
    Haptics.selectionAsync();
    LayoutAnimation.configureNext(SPRING_ANIMATION_CONFIG);
    setActiveFilter(filter);
  }, []);

  const handleRequestStudent = useCallback(
    (student: AvailableStudent) => {
      if (isReadOnly) return;
      setSelectedStudent(student);
      setIsSheetVisible(true);
    },
    [isReadOnly]
  );

  const handleCloseSheet = useCallback(() => {
    setIsSheetVisible(false);
    setSelectedStudent(null);
  }, []);

  const handleSubmitRequest = useCallback(
    async (reason: StudentRequestReason, reasonText?: string) => {
      if (!selectedStudent || isReadOnly) return;

      try {
        await create({
          student_id: selectedStudent.id,
          reason,
          reason_text: reasonText,
        });

        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

        // Close sheet and refetch first
        handleCloseSheet();
        refetch();

        // Determine success message based on auto-approval
        const wasAutoApproved = !selectedStudent.current_instructor;
        const successTitle = wasAutoApproved
          ? t("instructor.studentRequests.requestSuccessAssigned")
          : t("instructor.studentRequests.requestSuccess");

        showSuccess({
          title: successTitle,
          message: "",
        });
      } catch (error: unknown) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        const errorMessage =
          error instanceof Error ? error.message : t("instructor.studentRequests.requestFailed");
        showError({
          title: t("instructor.studentRequests.requestFailed"),
          message: errorMessage,
        });
      }
    },
    [selectedStudent, isReadOnly, create, t, handleCloseSheet, refetch, showSuccess, showError]
  );

  // Render content based on loading state
  const renderContent = () => {
    if (isLoading || refreshing) {
      return (
        <>
          <StudentCardSkeleton />
          <StudentCardSkeleton />
          <StudentCardSkeleton />
          <StudentCardSkeleton />
        </>
      );
    }

    if (filteredStudents.length === 0) {
      return (
        <Animated.View style={[styles.emptyState, { opacity: headerFadeAnim }]}>
          <User size={48} color={colors.textSecondary} />
          <Text style={styles.emptyStateTitle}>
            {t("instructor.studentRequests.noStudentsFound")}
          </Text>
          <Text style={styles.emptyStateText}>
            {t("instructor.studentRequests.noStudentsFoundDesc")}
          </Text>
        </Animated.View>
      );
    }

    return filteredStudents.map((student, index) => (
      <AnimatedStudentCard
        key={student.id}
        student={student}
        index={index}
        onRequest={handleRequestStudent}
      />
    ));
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <Animated.View style={[styles.header, { opacity: headerFadeAnim }]}>
        <Pressable style={styles.backButton} onPress={handleBack}>
          <ChevronLeft size={24} color={colors.text} />
        </Pressable>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>{t("instructor.studentRequests.title")}</Text>
          <Text style={styles.headerSubtitle}>{t("instructor.studentRequests.subtitle")}</Text>
        </View>
      </Animated.View>

      {/* Search Bar */}
      <Animated.View
        style={[
          styles.searchContainer,
          {
            shadowOpacity: searchAnimatedStyles.shadowOpacity,
            shadowRadius: searchAnimatedStyles.shadowRadius,
            borderColor: searchAnimatedStyles.borderColor,
            borderWidth: 1,
          },
        ]}
      >
        <Search size={20} color={isSearchFocused ? colors.primary : colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder={t("instructor.studentRequests.searchPlaceholder")}
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <Pressable
            onPress={handleClearSearch}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={20} color={colors.textSecondary} />
          </Pressable>
        )}
      </Animated.View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        {FILTER_OPTIONS.map((option) => {
          const isActive = activeFilter === option.key;
          return (
            <Pressable
              key={option.key}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => handleFilterChange(option.key)}
            >
              <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                {t(`instructor.studentRequests.${option.labelKey}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Results Count */}
      {!isLoading && filteredStudents.length > 0 && (
        <Text style={styles.resultsCount}>
          {t("instructor.studentRequests.availableStudents")} ({filteredStudents.length})
        </Text>
      )}

      {/* Students List */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="transparent" />
        }
        keyboardShouldPersistTaps="handled"
      >
        {renderContent()}
      </ScrollView>

      {/* Background Fetching Indicator */}
      {isFetching && !isLoading && !refreshing && (
        <View style={styles.fetchingIndicator}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )}

      {/* Reason Selection Sheet */}
      <ReasonSelectionSheet
        visible={isSheetVisible}
        onClose={handleCloseSheet}
        selectedStudent={selectedStudent}
        onSubmit={handleSubmitRequest}
        isSubmitting={isCreating}
        showWarning={showWarning}
      />

      <FeedbackModalComponent />
    </SafeAreaView>
  );
}

// ============================================================================
// Styles
// ============================================================================

const useScreenStyles = createThemedStyles((colors) => ({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },

  // Filter Chips
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 10,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    backgroundColor: colors.primary + "15",
    borderColor: colors.primary,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.primary,
    fontWeight: "600",
  },

  // Results count
  resultsCount: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    marginHorizontal: 16,
    marginBottom: 12,
  },

  // Scroll Content
  scrollContent: {
    padding: 16,
    paddingTop: 0,
    paddingBottom: 100,
    gap: 12,
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
    gap: 12,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    marginTop: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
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
  studentCardDisabled: {
    opacity: 0.7,
  },
  studentInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  studentDetails: {
    flex: 1,
    marginLeft: 12,
  },
  studentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  studentId: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
  },

  // Status Badge
  statusRow: {
    flexDirection: "row",
    marginTop: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  statusBadgeSuccess: {
    backgroundColor: colors.success + "15",
  },
  statusBadgeInfo: {
    backgroundColor: colors.info + "15",
  },
  statusBadgeWarning: {
    backgroundColor: colors.warning + "15",
  },
  statusBadgeTextSuccess: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.success,
  },
  statusBadgeTextInfo: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.info,
  },
  statusBadgeTextWarning: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.warning,
  },

  // Classes
  classesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
    gap: 8,
  },
  classChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.primary + "15",
  },
  classChipText: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.primary,
  },

  // Warning Box
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.warning + "10",
    gap: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: colors.warning,
  },

  // Fetching Indicator
  fetchingIndicator: {
    position: "absolute",
    top: 180,
    alignSelf: "center",
    backgroundColor: colors.surface,
    padding: 12,
    borderRadius: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },

  // Bottom Sheet Styles
  selectedStudentCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    backgroundColor: colors.background,
    borderRadius: 12,
    marginBottom: 20,
  },
  selectedStudentInfo: {
    marginLeft: 12,
  },
  selectedStudentName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  selectedStudentEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12,
  },

  reasonsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  reasonChip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reasonChipSelected: {
    backgroundColor: colors.primary + "15",
    borderColor: colors.primary,
  },
  reasonChipText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  reasonChipTextSelected: {
    color: colors.primary,
  },

  notesContainer: {
    marginTop: 4,
  },
  notesLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
    marginBottom: 8,
  },
  notesInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    fontSize: 14,
    color: colors.text,
    minHeight: 100,
  },

  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 999,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
}));
