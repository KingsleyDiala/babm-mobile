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
  Animated as RNAnimated,
  Linking,
  LayoutAnimation,
  Platform,
  UIManager,
  TextInput,
  InteractionManager,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import * as ExpoClipboard from "expo-clipboard";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  Phone,
  Mail,
  Calendar,
  Clock,
  CheckCircle,
  MessageCircle,
  FileText,
  Eye,
  Heart,
  Car,
  ClipboardCheck,
  GraduationCap,
  AlertTriangle,
  Upload,
  Download,
  ExternalLink,
  ShieldCheck,
  BookOpen,
  Wallet,
  Award,
  Copy,
  Pencil,
  Trash2,
  StickyNote,
  MapPin,
  Cake,
  Timer,
  BarChart3,
  XCircle,
  UserX,
} from "lucide-react-native";
import Svg, { Circle } from "react-native-svg";
import {
  format,
  parseISO,
  differenceInMinutes,
  differenceInDays,
  differenceInYears,
  differenceInMonths,
} from "date-fns";
import { de, enUS } from "date-fns/locale";

import { useTranslation, getCurrentLocale } from "@/i18n";
import {
  BlurredHeaderScreen,
  Button,
  Avatar,
  Skeleton,
  SkeletonText,
  SkeletonAvatar,
  HtmlContent,
  BottomSheet,
} from "@/components/ui";
import { useFeedback } from "@/hooks/useFeedback";
import { useConfirmation } from "@/hooks/useConfirmation";
import { createThemedStyles, useStyles } from "@/styles";
import { ANIMATION_DURATION, STAGGER_DELAY, ANIMATION_EASING } from "@/utils/animations";
import {
  useInstructorStudents,
  useInstructorLessons,
  useInstructorStudentDocuments,
  useInstructorStudentNotes,
  useStudentClassesProgress,
  useMobileRestrictions,
} from "@/hooks";
import { useRegulatoryStatus } from "@/hooks/useRegulatoryStatus";
import { useAdkProgress, useGrundfahraufgaben } from "@/hooks/useAdkProgress";
import { AdkStarRating, AdkStageCard, AdkGfaChecklist } from "@/components/adk";
import { RegulatoryStatusCard, RegulatoryStatusCardSkeleton } from "@/components/student";
import type { InstructorStudentNote } from "@/types";
import type { ComplianceDocument } from "@/types/compliance-document";
import {
  COMPLIANCE_DOCUMENT_TYPES,
  isDocumentVerified,
  isPendingVerification,
  isDocumentRejected,
  isDocumentExpired,
  isExpiringSoon,
} from "@/types/compliance-document";

// Enable LayoutAnimation for Android
if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Tab types
type ProfileTab = "lessons" | "adk" | "documents" | "notes";

// Lesson status types
type LessonStatus = "completed" | "upcoming";

// Document types and interfaces
type DocumentStatus = "missing" | "uploaded" | "verified" | "expired" | "pending";
type DocumentCategory = "required" | "training" | "exams" | "administrative";

interface StudentDocument {
  id: string;
  type: string;
  name: string;
  category: DocumentCategory;
  status: DocumentStatus;
  icon: React.ElementType;
  iconColor: string;
  uploadedAt?: string;
  expiresAt?: string;
  fileUrl?: string;
  isSystemGenerated?: boolean;
  statusText?: string;
  description?: string;
}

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

// Document Item Component
function DocumentItem({
  document,
  onPress,
  dateLocale,
}: {
  document: StudentDocument;
  onPress: (doc: StudentDocument) => void;
  dateLocale: typeof de | typeof enUS;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const IconComponent = document.icon;

  // Calculate if document is expiring soon (within 30 days)
  const isExpiringSoon = useMemo(() => {
    if (!document.expiresAt) return false;
    const daysUntilExpiry = differenceInDays(parseISO(document.expiresAt), new Date());
    return daysUntilExpiry > 0 && daysUntilExpiry <= 30;
  }, [document.expiresAt]);

  // Format expiry date
  const expiryText = useMemo(() => {
    if (!document.expiresAt) return null;
    const expiryDate = parseISO(document.expiresAt);
    const daysUntilExpiry = differenceInDays(expiryDate, new Date());

    if (daysUntilExpiry < 0) {
      return t("instructor.students.documentDetails.expiry.expiredOn", {
        date: format(expiryDate, "d. MMM yyyy", { locale: dateLocale }),
      });
    }
    if (daysUntilExpiry === 0) {
      return t("instructor.students.documentDetails.expiry.expiresToday");
    }
    if (daysUntilExpiry <= 30) {
      return t("instructor.students.documentDetails.expiry.expiresIn", { days: daysUntilExpiry });
    }
    return t("instructor.students.documentDetails.expiry.validUntil", {
      date: format(expiryDate, "d. MMM yyyy", { locale: dateLocale }),
    });
  }, [document.expiresAt, dateLocale, t]);

  // Get status badge color and text
  const statusConfig = useMemo(() => {
    switch (document.status) {
      case "verified":
        return {
          color: colors.success,
          bgColor: colors.success + "15",
          text: t("instructor.students.documentDetails.status.verified"),
        };
      case "uploaded":
        return {
          color: colors.info,
          bgColor: colors.info + "15",
          text: t("instructor.students.documentDetails.status.uploaded"),
        };
      case "pending":
        return {
          color: colors.warning,
          bgColor: colors.warning + "15",
          text: t("instructor.students.documentDetails.status.pending"),
        };
      case "expired":
        return {
          color: colors.error,
          bgColor: colors.error + "15",
          text: t("instructor.students.documentDetails.status.expired"),
        };
      case "missing":
      default:
        return {
          color: colors.textSecondary,
          bgColor: colors.border,
          text: t("instructor.students.documentDetails.status.missing"),
        };
    }
  }, [document.status, colors, t]);

  // Get action icon
  const ActionIcon = useMemo(() => {
    if (document.status === "missing") return Upload;
    if (document.isSystemGenerated) return ExternalLink;
    return Download;
  }, [document.status, document.isSystemGenerated]);

  return (
    <Pressable
      style={({ pressed }) => [styles.documentItem, pressed && styles.documentItemPressed]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress(document);
      }}
    >
      {/* Icon */}
      <View style={[styles.documentIcon, { backgroundColor: document.iconColor + "15" }]}>
        <IconComponent size={20} color={document.iconColor} />
      </View>

      {/* Content */}
      <View style={styles.documentContent}>
        <View style={styles.documentHeader}>
          <Text style={styles.documentName} numberOfLines={1}>
            {document.name}
          </Text>
          <View style={[styles.documentStatusBadge, { backgroundColor: statusConfig.bgColor }]}>
            <Text style={[styles.documentStatusText, { color: statusConfig.color }]}>
              {statusConfig.text}
            </Text>
          </View>
        </View>

        {/* Description or status text */}
        {document.statusText && (
          <Text style={styles.documentDescription}>{document.statusText}</Text>
        )}

        {/* Expiry info */}
        {expiryText && (
          <View style={styles.documentExpiryRow}>
            {(isExpiringSoon || document.status === "expired") && (
              <AlertTriangle
                size={12}
                color={document.status === "expired" ? colors.error : colors.warning}
              />
            )}
            <Text
              style={[
                styles.documentExpiryText,
                document.status === "expired" && { color: colors.error },
                isExpiringSoon && { color: colors.warning },
              ]}
            >
              {expiryText}
            </Text>
          </View>
        )}

        {/* Upload date for uploaded docs */}
        {document.uploadedAt && document.status !== "missing" && (
          <Text style={styles.documentUploadedText}>
            {t("instructor.students.documentDetails.expiry.uploadedOn", {
              date: format(parseISO(document.uploadedAt), "d. MMM yyyy", { locale: dateLocale }),
            })}
          </Text>
        )}
      </View>

      {/* Action */}
      <View style={styles.documentAction}>
        <ActionIcon size={18} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}

// Document Category Section
function DocumentCategorySection({
  title,
  documents,
  onDocumentPress,
  dateLocale,
}: {
  title: string;
  documents: StudentDocument[];
  onDocumentPress: (doc: StudentDocument) => void;
  dateLocale: typeof de | typeof enUS;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();

  // Count missing required documents
  const missingCount = documents.filter((d) => d.status === "missing").length;

  return (
    <View style={styles.documentCategory}>
      <View style={styles.documentCategoryHeader}>
        <Text style={styles.documentCategoryTitle}>{title}</Text>
        {missingCount > 0 && (
          <View style={[styles.documentMissingBadge, { backgroundColor: colors.error + "15" }]}>
            <Text style={[styles.documentMissingText, { color: colors.error }]}>
              {missingCount}
            </Text>
          </View>
        )}
      </View>
      <View style={styles.documentCategoryContent}>
        {documents.map((doc, index) => (
          <View key={doc.id}>
            <DocumentItem document={doc} onPress={onDocumentPress} dateLocale={dateLocale} />
            {index < documents.length - 1 && <View style={styles.documentDivider} />}
          </View>
        ))}
      </View>
    </View>
  );
}

// Note Item Component with swipe-to-delete
function NoteItem({
  note,
  canModify,
  onEdit,
  onDelete,
  isDeleting,
  dateLocale,
}: {
  note: InstructorStudentNote;
  canModify: boolean;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting: boolean;
  dateLocale: typeof de | typeof enUS;
}) {
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const swipeableRef = useRef<Swipeable>(null);

  // Format relative time
  const formatRelativeTime = useCallback(
    (dateStr: string) => {
      const date = parseISO(dateStr);
      const now = new Date();
      const diffMinutes = differenceInMinutes(now, date);
      const diffDays = differenceInDays(now, date);

      if (diffMinutes < 1) return t("instructor.students.notesSection.justNow");
      if (diffMinutes < 60)
        return t("instructor.students.notesSection.minutesAgo", { count: diffMinutes });
      if (diffMinutes < 1440)
        return t("instructor.students.notesSection.hoursAgo", {
          count: Math.floor(diffMinutes / 60),
        });
      if (diffDays === 0) return t("instructor.students.notesSection.today");
      if (diffDays === 1) return t("instructor.students.notesSection.yesterday");
      if (diffDays < 7) return t("instructor.students.notesSection.daysAgo", { count: diffDays });
      return format(date, "d. MMM yyyy", { locale: dateLocale });
    },
    [t, dateLocale]
  );

  const handleDelete = useCallback(() => {
    swipeableRef.current?.close();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onDelete();
  }, [onDelete]);

  const handleEdit = useCallback(() => {
    if (canModify) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onEdit();
    }
  }, [canModify, onEdit]);

  // Render swipe-to-delete action (only if canModify)
  const renderRightActions = useCallback(
    (
      progress: RNAnimated.AnimatedInterpolation<number>,
      dragX: RNAnimated.AnimatedInterpolation<number>
    ) => {
      if (!canModify) return null;

      const translateX = dragX.interpolate({
        inputRange: [-80, 0],
        outputRange: [0, 80],
        extrapolate: "clamp",
      });

      const opacity = progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
      });

      return (
        <RNAnimated.View style={[styles.noteSwipeAction, { opacity, transform: [{ translateX }] }]}>
          <Pressable
            style={[styles.noteSwipeButton, styles.noteDeleteButton]}
            onPress={handleDelete}
            disabled={isDeleting}
          >
            <Trash2 size={22} color="#FFFFFF" />
          </Pressable>
        </RNAnimated.View>
      );
    },
    [canModify, handleDelete, isDeleting, styles]
  );

  const instructorName = `${note.instructor.first_name} ${note.instructor.last_name}`;
  const wasEdited = note.updated_at !== note.created_at;
  const timeText = formatRelativeTime(wasEdited ? note.updated_at : note.created_at);

  const noteContent = (
    <Pressable
      style={({ pressed }) => [styles.noteItem, canModify && pressed && styles.noteItemPressed]}
      onPress={handleEdit}
      disabled={!canModify}
    >
      {/* Note Header */}
      <View style={styles.noteHeader}>
        <View style={styles.noteAuthor}>
          <Avatar size="sm" name={instructorName} source={note.instructor.image?.url} />
          <View style={styles.noteAuthorInfo}>
            <Text style={styles.noteAuthorName}>{instructorName}</Text>
            <Text style={styles.noteTime}>
              {timeText}
              {wasEdited && ` · ${t("instructor.students.notesSection.edited")}`}
            </Text>
          </View>
        </View>
        {/* Edit hint for notes that can be modified */}
        {canModify && (
          <View style={styles.noteEditHint}>
            <Pencil size={14} color={colors.textTertiary} />
          </View>
        )}
      </View>

      {/* Note Content */}
      <Text style={styles.noteContent}>{note.content}</Text>
    </Pressable>
  );

  // Wrap in Swipeable only if user can modify
  if (canModify) {
    return (
      <Swipeable
        ref={swipeableRef}
        renderRightActions={renderRightActions}
        rightThreshold={40}
        overshootRight={false}
        friction={2}
      >
        {noteContent}
      </Swipeable>
    );
  }

  return noteContent;
}

// Animated Progress Bar Component
interface AnimatedProgressBarProps {
  progress: number;
  color: string;
  height?: number;
  borderRadius?: number;
}

function AnimatedProgressBar({
  progress,
  color,
  height = 8,
  borderRadius = 4,
}: AnimatedProgressBarProps) {
  const animatedWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate to target progress with spring effect
    Animated.spring(animatedWidth, {
      toValue: Math.min(progress, 100),
      useNativeDriver: false, // width animation requires useNativeDriver: false
      tension: 50,
      friction: 8,
    }).start();
  }, [progress, animatedWidth]);

  return (
    <Animated.View
      style={{
        height,
        borderRadius,
        backgroundColor: color,
        width: animatedWidth.interpolate({
          inputRange: [0, 100],
          outputRange: ["0%", "100%"],
        }),
      }}
    />
  );
}

// Skeleton Loading Component
function StudentProfileSkeleton() {
  const styles = useScreenStyles();

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      {/* Profile Header Skeleton */}
      <View style={styles.profileHeader}>
        <SkeletonAvatar size={96} />
        <SkeletonText width={180} height={22} style={{ marginTop: 12 }} />
        <View style={styles.contactButtons}>
          <View style={{ alignItems: "center", gap: 6 }}>
            <Skeleton width={52} height={52} borderRadius={26} />
            <SkeletonText width={40} height={12} />
          </View>
          <View style={{ alignItems: "center", gap: 6 }}>
            <Skeleton width={52} height={52} borderRadius={26} />
            <SkeletonText width={60} height={12} />
          </View>
          <View style={{ alignItems: "center", gap: 6 }}>
            <Skeleton width={52} height={52} borderRadius={26} />
            <SkeletonText width={50} height={12} />
          </View>
        </View>
      </View>

      {/* Contact Card Skeleton */}
      <View style={styles.contactCard}>
        {[1, 2, 3].map((i) => (
          <View key={i}>
            <View style={styles.contactRow}>
              <Skeleton width={40} height={40} borderRadius={12} />
              <View style={styles.contactInfo}>
                <SkeletonText width={60} height={12} style={{ marginBottom: 4 }} />
                <SkeletonText width={150} height={15} />
              </View>
            </View>
            {i < 3 && <View style={styles.contactDivider} />}
          </View>
        ))}
      </View>

      {/* Progress Card Skeleton */}
      <View style={styles.progressCard}>
        <SkeletonText width={120} height={16} style={{ marginBottom: 16 }} />
        <View style={styles.progressContent}>
          <Skeleton width={100} height={100} borderRadius={50} />
          <View style={styles.progressDetails}>
            <SkeletonText width={100} height={32} />
            <SkeletonText width={80} height={13} style={{ marginTop: 4 }} />
            <Skeleton width={150} height={32} borderRadius={8} style={{ marginTop: 12 }} />
          </View>
        </View>
      </View>

      {/* Tabs Skeleton */}
      <View style={styles.tabsWrapper}>
        <View style={{ flexDirection: "row", paddingHorizontal: 16, gap: 10 }}>
          <Skeleton width={100} height={44} borderRadius={24} />
          <Skeleton width={100} height={44} borderRadius={24} />
          <Skeleton width={80} height={44} borderRadius={24} />
        </View>
      </View>
    </ScrollView>
  );
}

export default function StudentProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const styles = useScreenStyles();
  const { colors } = useStyles();
  const { t } = useTranslation();
  const locale = getCurrentLocale();
  const dateLocale = locale === "de" ? de : enUS;

  // Feedback hooks
  const { showInfo, showSuccess, showError, FeedbackModalComponent } = useFeedback();
  const { confirm, ConfirmationModalComponent } = useConfirmation();

  // Mobile restrictions
  const { canSeeStudentContacts, canAccessDocuments } = useMobileRestrictions();

  const [activeTab, setActiveTab] = useState<ProfileTab>("lessons");

  // Fetch students from API
  const { students, isLoading: isStudentsLoading } = useInstructorStudents();

  // Fetch lessons for this student
  const { lessons, isLoading: isLessonsLoading } = useInstructorLessons({
    studentId: id,
    enabled: !!id,
  });

  // Fetch documents for this student
  const {
    isLoading: isDocumentsLoading,
    getComplianceDocumentUrl,
    getComplianceDocByType,
  } = useInstructorStudentDocuments(id || "", {
    enabled: !!id,
  });

  // Fetch notes for this student
  const {
    notes,
    isLoading: isNotesLoading,
    createNote,
    isCreating,
    updateNote,
    isUpdating,
    deleteNote,
    isDeleting,
    deletingNoteId,
    canModify,
  } = useInstructorStudentNotes({
    studentId: id || "",
    enabled: !!id,
  });

  // Fetch class-based training progress for this student
  const {
    classBreakdowns,
    isLoading: isProgressLoading,
    getStatusColor,
    overallProgress: trainingOverallProgress,
  } = useStudentClassesProgress({
    studentId: id || "",
    enabled: !!id,
  });

  // State for selected class in training progress
  const [selectedClassIndex, setSelectedClassIndex] = useState(0);

  // Regulatory status for currently selected class
  const selectedClassId = classBreakdowns[selectedClassIndex]?.classId || "";
  const { status: regulatoryStatus, isLoading: isRegulatoryLoading } = useRegulatoryStatus({
    studentId: id || "",
    classId: selectedClassId,
    enabled: !!id && !!selectedClassId,
  });

  // ADK progress for this student (used in ADK tab)
  const { progress: adkProgress, isLoading: isAdkLoading } = useAdkProgress({
    studentId: id || "",
    classId: selectedClassId,
    enabled: !!id && !!selectedClassId,
  });

  const { checklist: gfaChecklist, isLoading: gfaLoading } = useGrundfahraufgaben({
    studentId: id || "",
    classId: selectedClassId,
    enabled: !!id && !!selectedClassId && activeTab === "adk",
  });

  const [adkShowGfa, setAdkShowGfa] = useState(false);
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});

  const toggleAdkStage = useCallback((stage: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setExpandedStages((prev) => ({ ...prev, [stage]: !prev[stage] }));
  }, []);

  // Note editing state
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [editingNote, setEditingNote] = useState<InstructorStudentNote | null>(null);
  const [noteContent, setNoteContent] = useState("");

  // Find the specific student by ID
  const student = useMemo(() => {
    if (!id || !students.length) return null;
    return students.find((s) => s.id === id) || null;
  }, [id, students]);

  // Transform lessons to display format
  const studentLessons = useMemo(() => {
    if (!lessons.length) return [];
    const now = new Date();
    return (
      lessons
        .filter((lesson) => lesson.student_id === id)
        .map((lesson) => {
          const startDate = parseISO(lesson.start);
          const endDate = parseISO(lesson.end);
          const durationMinutes = differenceInMinutes(endDate, startDate);
          const hours = Math.floor(durationMinutes / 60);
          const mins = durationMinutes % 60;
          const durationStr =
            hours > 0
              ? mins > 0
                ? `${hours},${Math.round(mins / 6)} ${t("instructor.students.hoursShort")}`
                : `${hours} ${t("instructor.students.hoursShort")}`
              : `${mins} Min`;

          const isCompleted = lesson.status === "COMPLETED" || startDate < now;

          return {
            id: lesson.id,
            title: getLessonTypeLabel(lesson.type),
            date: format(startDate, "d. MMM yyyy", { locale: dateLocale }),
            time: format(startDate, "HH:mm") + " Uhr",
            duration: durationStr,
            status: isCompleted ? ("completed" as LessonStatus) : ("upcoming" as LessonStatus),
            notes: lesson.instructor_notes || undefined,
            // Keep original date for sorting
            sortDate: startDate,
          };
        })
        // Sort by date from most recent to oldest
        .sort((a, b) => b.sortDate.getTime() - a.sortDate.getTime())
    );
  }, [lessons, id, t, dateLocale]);

  // Helper function to get lesson type label
  function getLessonTypeLabel(type: string): string {
    const typeLabels: Record<string, string> = {
      NORMAL: "Normale Fahrstunde",
      HIGHWAY: "Autobahnfahrt",
      OVERLAND: "Überlandfahrt",
      NIGHT: "Nachtfahrt",
      SPECIAL: "Sonderfahrt",
      EXAM: "Prüfungsvorbereitung",
      FIRST: "Erste Fahrstunde",
      PARKING: "Einparken",
      CITY: "Stadtfahrt",
      BASIC: "Grundfahrübungen",
    };
    return typeLabels[type?.toUpperCase()] || type || "Fahrstunde";
  }

  // Pre-calculate hours for documents (needed before studentDocuments useMemo)
  const completedHours = student?.completed_hours ?? 0;
  const totalHours = student?.total_hours ?? 40;

  // Helper to get icon for compliance document type
  const getComplianceDocIcon = (type: string) => {
    switch (type) {
      case "FIRST_AID":
        return Heart;
      case "EYE_TEST_GROUP1":
      case "EYE_TEST_GROUP2":
        return Eye;
      case "MEDICAL_EXAM":
        return ShieldCheck;
      case "BIOMETRIC_PHOTO":
        return FileText;
      default:
        return FileText;
    }
  };

  // Helper to get icon color for compliance document type
  const getComplianceDocIconColor = useCallback(
    (type: string) => {
      switch (type) {
        case "FIRST_AID":
          return colors.error;
        case "EYE_TEST_GROUP1":
        case "EYE_TEST_GROUP2":
          return colors.info;
        case "MEDICAL_EXAM":
          return colors.primary;
        case "BIOMETRIC_PHOTO":
          return colors.warning;
        default:
          return colors.textSecondary;
      }
    },
    [colors]
  );

  // Map compliance document status to UI status
  const mapComplianceStatus = (doc: ComplianceDocument): DocumentStatus => {
    if (isDocumentExpired(doc)) return "expired";
    if (isDocumentVerified(doc)) return "verified";
    if (isPendingVerification(doc)) return "uploaded";
    if (isDocumentRejected(doc)) return "pending"; // Rejected maps to pending (needs resubmit)
    return "pending";
  };

  // Get document name from translation or fallback to type metadata
  const getComplianceDocName = useCallback(
    (type: string): string => {
      // Find the type info from the array
      const typeInfo = COMPLIANCE_DOCUMENT_TYPES.find((docType) => docType.type === type);
      // Try translation first, then fallback to type label
      const translationKey = `instructor.students.documentDetails.types.${type.toLowerCase().replace(/_/g, "")}`;
      const translated = t(translationKey);
      // If translation returns the key itself, use the type label
      return translated !== translationKey ? translated : typeInfo?.label || type;
    },
    [t]
  );

  // Generate student documents data from API
  const studentDocuments = useMemo((): StudentDocument[] => {
    if (!student) return [];

    const docs: StudentDocument[] = [];

    // Calculate special drives completed from lessons
    const specialDrivesCompleted = {
      highway: studentLessons.filter((l) => l.title === "Autobahnfahrt" && l.status === "completed")
        .length,
      overland: studentLessons.filter(
        (l) => l.title === "Überlandfahrt" && l.status === "completed"
      ).length,
      night: studentLessons.filter((l) => l.title === "Nachtfahrt" && l.status === "completed")
        .length,
    };
    const requiredSpecialDrives = { highway: 4, overland: 5, night: 3 };
    const allSpecialDrivesComplete =
      specialDrivesCompleted.highway >= requiredSpecialDrives.highway &&
      specialDrivesCompleted.overland >= requiredSpecialDrives.overland &&
      specialDrivesCompleted.night >= requiredSpecialDrives.night;

    // Required compliance document types (must match ComplianceDocumentType enum)
    const requiredTypes: Array<
      "FIRST_AID" | "EYE_TEST_GROUP1" | "EYE_TEST_GROUP2" | "MEDICAL_EXAM" | "BIOMETRIC_PHOTO"
    > = ["FIRST_AID", "EYE_TEST_GROUP1", "BIOMETRIC_PHOTO"];

    // Add compliance documents from API
    requiredTypes.forEach((docType) => {
      const apiDoc = getComplianceDocByType(docType);

      if (apiDoc) {
        // Document exists in API
        docs.push({
          id: apiDoc.id,
          type: apiDoc.document_type,
          name: getComplianceDocName(apiDoc.document_type),
          category: "required" as DocumentCategory,
          status: mapComplianceStatus(apiDoc),
          icon: getComplianceDocIcon(apiDoc.document_type),
          iconColor: getComplianceDocIconColor(apiDoc.document_type),
          uploadedAt: apiDoc.created_at,
          expiresAt: apiDoc.expiry_date || undefined,
          fileUrl: apiDoc.file_id || undefined, // Will use getComplianceDocumentUrl to get signed URL
          description: isExpiringSoon(apiDoc)
            ? t("instructor.students.documentDetails.descriptions.expiringSoon")
            : undefined,
        });
      } else {
        // Document missing - add placeholder
        docs.push({
          id: `missing-${docType}`,
          type: docType,
          name: getComplianceDocName(docType),
          category: "required" as DocumentCategory,
          status: "missing" as DocumentStatus,
          icon: getComplianceDocIcon(docType),
          iconColor: colors.textSecondary,
        });
      }
    });

    // Training Documents (System Generated based on lessons)
    docs.push({
      id: "training-record",
      type: "TRAINING_RECORD",
      name: t("instructor.students.documentDetails.types.trainingRecord"),
      category: "training" as DocumentCategory,
      status: completedHours > 0 ? ("verified" as DocumentStatus) : ("pending" as DocumentStatus),
      icon: ClipboardCheck,
      iconColor: colors.success,
      isSystemGenerated: true,
      statusText: t("instructor.students.documentDetails.descriptions.hoursCompleted", {
        completed: completedHours,
        total: totalHours,
      }),
    });

    docs.push({
      id: "special-drives",
      type: "SPECIAL_DRIVES",
      name: t("instructor.students.documentDetails.types.specialDrives"),
      category: "training" as DocumentCategory,
      status: allSpecialDrivesComplete
        ? ("verified" as DocumentStatus)
        : ("pending" as DocumentStatus),
      icon: Car,
      iconColor: colors.warning,
      isSystemGenerated: true,
      statusText: t("instructor.students.documentDetails.descriptions.specialDrivesStatus", {
        highway: specialDrivesCompleted.highway,
        highwayReq: requiredSpecialDrives.highway,
        overland: specialDrivesCompleted.overland,
        overlandReq: requiredSpecialDrives.overland,
        night: specialDrivesCompleted.night,
        nightReq: requiredSpecialDrives.night,
      }),
    });

    // Exams
    docs.push({
      id: "theory-exam",
      type: "THEORY_EXAM",
      name: t("instructor.students.documentDetails.types.theoryExam"),
      category: "exams" as DocumentCategory,
      status: "pending" as DocumentStatus,
      icon: GraduationCap,
      iconColor: colors.primary,
      statusText: t("instructor.students.documentDetails.status.notYetTaken"),
    });

    // Administrative
    docs.push({
      id: "license-application",
      type: "LICENSE_APPLICATION",
      name: t("instructor.students.documentDetails.types.licenseApplication"),
      category: "administrative" as DocumentCategory,
      status: "missing" as DocumentStatus,
      icon: FileText,
      iconColor: colors.textSecondary,
      description: t("instructor.students.documentDetails.descriptions.licenseApplication"),
    });

    return docs;
  }, [
    student,
    studentLessons,
    completedHours,
    totalHours,
    colors,
    t,
    getComplianceDocByType,
    getComplianceDocIconColor,
    getComplianceDocName,
  ]);

  // Group documents by category
  const documentsByCategory = useMemo(() => {
    const grouped: Record<DocumentCategory, StudentDocument[]> = {
      required: [],
      training: [],
      exams: [],
      administrative: [],
    };
    studentDocuments.forEach((doc) => {
      grouped[doc.category].push(doc);
    });
    return grouped;
  }, [studentDocuments]);

  // Handle document press - view or download document
  const handleDocumentPress = useCallback(
    async (doc: StudentDocument) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (doc.status === "missing") {
        // Document is missing - inform instructor
        showInfo({
          title: t("instructor.students.documentDetails.actions.missingTitle"),
          message: t("instructor.students.documentDetails.actions.missingMessage", {
            name: doc.name,
          }),
        });
        return;
      }

      if (doc.isSystemGenerated) {
        // System-generated documents (training record, special drives) - just show info
        showInfo({
          title: doc.name,
          message:
            doc.statusText || t("instructor.students.documentDetails.actions.systemGenerated"),
        });
        return;
      }

      if (doc.fileUrl) {
        // Has a file - try to get signed URL and open
        try {
          const signedUrl = await getComplianceDocumentUrl(doc.fileUrl);
          const canOpen = await Linking.canOpenURL(signedUrl);
          if (canOpen) {
            await Linking.openURL(signedUrl);
          } else {
            showError({
              title: t("common.error"),
              message: t("instructor.students.documentDetails.errors.cannotOpenFile"),
            });
          }
        } catch {
          showError({
            title: t("common.error"),
            message: t("instructor.students.documentDetails.errors.loadingFile"),
          });
        }
      } else {
        // No file attached - show info about document status
        const statusMessage =
          doc.status === "verified"
            ? t("instructor.students.documentDetails.status.verifiedNoFile")
            : doc.status === "uploaded"
              ? t("instructor.students.documentDetails.status.pendingVerification")
              : doc.status === "expired"
                ? t("instructor.students.documentDetails.status.expired")
                : t("instructor.students.documentDetails.status.pending");

        showInfo({ title: doc.name, message: statusMessage });
      }
    },
    [t, getComplianceDocumentUrl, showInfo, showError]
  );

  // Animation values
  const profileHeaderAnim = useRef(new Animated.Value(0)).current;
  const profileHeaderTranslate = useRef(new Animated.Value(20)).current;
  const contactCardAnim = useRef(new Animated.Value(0)).current;
  const contactCardTranslate = useRef(new Animated.Value(20)).current;
  const progressCardAnim = useRef(new Animated.Value(0)).current;
  const progressCardTranslate = useRef(new Animated.Value(20)).current;
  const tabsAnim = useRef(new Animated.Value(0)).current;
  const contentAnim = useRef(new Animated.Value(0)).current;

  // Copy animation values
  const phoneCopyAnim = useRef(new Animated.Value(1)).current;
  const emailCopyAnim = useRef(new Animated.Value(1)).current;
  const [copiedField, setCopiedField] = useState<"phone" | "email" | null>(null);

  // Handle copy with animation
  const handleCopy = useCallback(
    async (text: string, field: "phone" | "email") => {
      const animValue = field === "phone" ? phoneCopyAnim : emailCopyAnim;

      // Copy to clipboard
      await ExpoClipboard.setStringAsync(text);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Set copied state
      setCopiedField(field);

      // Animate: scale down then up (pop effect)
      Animated.sequence([
        Animated.timing(animValue, {
          toValue: 0.6,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.spring(animValue, {
          toValue: 1,
          friction: 3,
          tension: 200,
          useNativeDriver: true,
        }),
      ]).start();

      // Reset copied state after delay
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1500);
    },
    [phoneCopyAnim, emailCopyAnim]
  );

  // Computed student data
  const studentName = student ? `${student.first_name} ${student.last_name}` : "";
  const studentPhone = student?.telephone || "";
  const studentEmail = student?.email || "";
  const studentImage = student?.image?.url || null;
  // Note: completedHours and totalHours are defined earlier for documents useMemo

  // Format enrolled date
  const enrolledDate = useMemo(() => {
    if (!student?.created_at) return "";
    try {
      return format(parseISO(student.created_at), "d. MMMM yyyy", { locale: dateLocale });
    } catch {
      return "";
    }
  }, [student?.created_at, dateLocale]);

  // Format next lesson info
  const nextLessonInfo = useMemo(() => {
    if (!student?.next_appointment) return { date: "", time: "" };
    try {
      const date = parseISO(student.next_appointment.start);
      return {
        date: format(date, "d. MMM yyyy", { locale: dateLocale }),
        time: format(date, "HH:mm") + " Uhr",
      };
    } catch {
      return { date: "", time: "" };
    }
  }, [student?.next_appointment, dateLocale]);

  // Calculate progress percentage
  const progressPercentage = useMemo(() => {
    if (!student) return 0;
    return Math.min(Math.round((completedHours / totalHours) * 100), 100);
  }, [student, completedHours, totalHours]);

  // Get remaining hours
  const remainingHours = useMemo(() => {
    return Math.max(totalHours - completedHours, 0);
  }, [totalHours, completedHours]);

  // Calculate student age from birthday
  const studentAge = useMemo(() => {
    if (!student?.birthday) return null;
    try {
      const birthDate = parseISO(student.birthday);
      return differenceInYears(new Date(), birthDate);
    } catch {
      return null;
    }
  }, [student?.birthday]);

  // Format birthday with age
  const formattedBirthday = useMemo(() => {
    if (!student?.birthday) return "";
    try {
      const birthDate = parseISO(student.birthday);
      const formattedDate = format(birthDate, "d. MMMM yyyy", { locale: dateLocale });
      return studentAge !== null
        ? `${formattedDate} (${studentAge} ${t("instructor.students.personalInfo.yearsOld")})`
        : formattedDate;
    } catch {
      return "";
    }
  }, [student?.birthday, dateLocale, studentAge, t]);

  // Format full address
  const formattedAddress = useMemo(() => {
    if (!student) return "";
    const parts = [student.address, student.postcode, student.city].filter(Boolean);
    return parts.join(", ");
  }, [student]);

  // Calculate learning duration
  const learningDuration = useMemo(() => {
    const startDate = student?.registered_at || student?.registration_date || student?.created_at;
    if (!startDate) return "";
    try {
      const start = parseISO(startDate);
      const now = new Date();
      const months = differenceInMonths(now, start);
      const years = Math.floor(months / 12);
      const remainingMonths = months % 12;

      if (years > 0 && remainingMonths > 0) {
        return t("instructor.students.personalInfo.durationYearsMonths", {
          years,
          months: remainingMonths,
        });
      } else if (years > 0) {
        return t("instructor.students.personalInfo.durationYears", { years });
      } else if (remainingMonths > 0) {
        return t("instructor.students.personalInfo.durationMonths", { months: remainingMonths });
      } else {
        return t("instructor.students.personalInfo.durationLessThanMonth");
      }
    } catch {
      return "";
    }
  }, [student?.registered_at, student?.registration_date, student?.created_at, t]);

  // Calculate attendance statistics from raw lessons data
  const attendanceStats = useMemo(() => {
    if (!lessons.length) {
      return {
        totalLessons: 0,
        completedLessons: 0,
        cancelledLessons: 0,
        noShowLessons: 0,
        attendanceRate: 0,
        cancellationRate: 0,
      };
    }

    // Filter lessons for this student and count by status
    const studentAppointments = lessons.filter((l) => l.student_id === id);
    const completedLessons = studentAppointments.filter((l) => l.status === "COMPLETED").length;
    const cancelledLessons = studentAppointments.filter((l) => l.status === "CANCELLED").length;
    const noShowLessons = studentAppointments.filter((l) => l.status === "NO_SHOW").length;

    // Total scheduled lessons (excluding planned/pending future lessons for rate calculation)
    const pastOrCompletedLessons = completedLessons + cancelledLessons + noShowLessons;

    // Calculate rates
    const attendanceRate =
      pastOrCompletedLessons > 0
        ? Math.round((completedLessons / pastOrCompletedLessons) * 100)
        : 100; // 100% if no past lessons

    const cancellationRate =
      pastOrCompletedLessons > 0
        ? Math.round(((cancelledLessons + noShowLessons) / pastOrCompletedLessons) * 100)
        : 0;

    return {
      totalLessons: studentAppointments.length,
      completedLessons,
      cancelledLessons,
      noShowLessons,
      attendanceRate,
      cancellationRate,
    };
  }, [lessons, id]);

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
    if (!student || !studentPhone) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const confirmed = await confirm({
      type: "info",
      title: t("instructor.students.call"),
      message: t("instructor.students.callConfirm", { name: studentName, phone: studentPhone }),
      confirmText: t("common.call"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      const phoneUrl = `tel:${studentPhone.replace(/[^0-9+]/g, "")}`;
      const canOpen = await Linking.canOpenURL(phoneUrl);
      if (canOpen) {
        await Linking.openURL(phoneUrl);
      } else {
        showError({
          title: t("common.error"),
          message: t("instructor.students.phoneAppNotFound"),
        });
      }
    }
  }, [student, studentName, studentPhone, t, confirm, showError]);

  // Handle message student
  const handleMessageStudent = useCallback(async () => {
    if (!student || !studentPhone) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const confirmed = await confirm({
      type: "info",
      title: t("instructor.students.message"),
      message: t("instructor.students.messageConfirm", { name: studentName }),
      confirmText: t("instructor.students.sendMessage"),
      cancelText: t("common.cancel"),
    });

    if (confirmed) {
      const smsUrl = `sms:${studentPhone.replace(/[^0-9+]/g, "")}`;
      const canOpen = await Linking.canOpenURL(smsUrl);
      if (canOpen) {
        await Linking.openURL(smsUrl);
      } else {
        showError({
          title: t("common.error"),
          message: t("instructor.students.messageAppNotFound"),
        });
      }
    }
  }, [student, studentName, studentPhone, t, confirm, showError]);

  // Handle schedule new lesson
  const handleScheduleLesson = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({
      pathname: "/(instructor)/lessons/new",
      params: { studentId: id },
    });
  }, [router, id]);

  // Handle delete note
  const handleDeleteNote = useCallback(
    async (noteId: string) => {
      const confirmed = await confirm({
        type: "danger",
        title: t("instructor.students.notesSection.deleteConfirmTitle"),
        message: t("instructor.students.notesSection.deleteConfirmMessage"),
        confirmText: t("instructor.students.notesSection.delete"),
        cancelText: t("instructor.students.notesSection.cancel"),
      });

      if (confirmed) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        try {
          await deleteNote(noteId);
          LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        } catch {
          // Error handled by hook
        }
      }
    },
    [t, confirm, deleteNote]
  );

  // Show skeleton while loading
  if (isStudentsLoading) {
    return (
      <BlurredHeaderScreen title="" onBack={() => router.back()}>
        <StudentProfileSkeleton />
      </BlurredHeaderScreen>
    );
  }

  // Show not found if student doesn't exist after loading
  if (!student && !isStudentsLoading) {
    return (
      <BlurredHeaderScreen
        title={t("instructor.students.studentProfile")}
        onBack={() => router.back()}
      >
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>{t("instructor.students.studentNotFound")}</Text>
        </View>
      </BlurredHeaderScreen>
    );
  }

  // Don't render if no student (should be covered by above but TypeScript safety)
  if (!student) {
    return null;
  }

  const tabs: { key: ProfileTab; labelKey: string }[] = [
    { key: "lessons", labelKey: "instructor.students.lessonHistory" },
    { key: "adk", labelKey: "instructor.students.adkProgress" },
    ...(canAccessDocuments
      ? [{ key: "documents" as ProfileTab, labelKey: "instructor.students.documents" }]
      : []),
    { key: "notes", labelKey: "instructor.students.notes" },
  ];

  return (
    <>
      <BlurredHeaderScreen
        title={t("instructor.students.studentProfile")}
        onBack={() => router.back()}
        contentPadding={0}
      >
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
          <Avatar source={studentImage} name={studentName} size="3xl" />
          <Text style={styles.studentName}>{studentName}</Text>

          {/* Contact Buttons */}
          <View style={styles.contactButtons}>
            {canSeeStudentContacts && (
              <Pressable
                style={({ pressed }) => [
                  styles.contactButton,
                  pressed && styles.contactButtonPressed,
                ]}
                onPress={handleCallStudent}
              >
                <View
                  style={[styles.contactButtonIcon, { backgroundColor: colors.success + "15" }]}
                >
                  <Phone size={20} color={colors.success} />
                </View>
                <Text style={styles.contactButtonLabel}>{t("common.call")}</Text>
              </Pressable>
            )}

            {canSeeStudentContacts && (
              <Pressable
                style={({ pressed }) => [
                  styles.contactButton,
                  pressed && styles.contactButtonPressed,
                ]}
                onPress={handleMessageStudent}
              >
                <View
                  style={[styles.contactButtonIcon, { backgroundColor: colors.primary + "15" }]}
                >
                  <MessageCircle size={20} color={colors.primary} />
                </View>
                <Text style={styles.contactButtonLabel}>{t("common.message")}</Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.contactButton,
                pressed && styles.contactButtonPressed,
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveTab("notes");
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setIsAddingNote(true);
                setNoteContent("");
              }}
            >
              <View style={[styles.contactButtonIcon, { backgroundColor: colors.warning + "15" }]}>
                <StickyNote size={20} color={colors.warning} />
              </View>
              <Text style={styles.contactButtonLabel}>
                {t("instructor.students.notesSection.addNote")}
              </Text>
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
          {canSeeStudentContacts && (
            <>
              <Pressable
                style={styles.contactRow}
                onPress={() => {
                  if (studentPhone) {
                    const phoneWithPrefix = studentPhone.startsWith("+")
                      ? studentPhone
                      : `+${studentPhone}`;
                    handleCopy(phoneWithPrefix, "phone");
                  }
                }}
                disabled={!studentPhone}
              >
                <View style={styles.contactIconContainer}>
                  <Phone size={18} color={colors.primary} />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>{t("instructor.profile.phone")}</Text>
                  <Text style={styles.contactText}>
                    {studentPhone
                      ? studentPhone.startsWith("+")
                        ? studentPhone
                        : `+${studentPhone}`
                      : "-"}
                  </Text>
                </View>
                {studentPhone && (
                  <Animated.View
                    style={[styles.copyIconContainer, { transform: [{ scale: phoneCopyAnim }] }]}
                  >
                    {copiedField === "phone" ? (
                      <CheckCircle size={16} color={colors.success} />
                    ) : (
                      <Copy size={16} color={colors.textSecondary} />
                    )}
                  </Animated.View>
                )}
              </Pressable>
              <View style={styles.contactDivider} />
              <Pressable
                style={styles.contactRow}
                onPress={() => {
                  if (studentEmail) {
                    handleCopy(studentEmail, "email");
                  }
                }}
                disabled={!studentEmail}
              >
                <View style={styles.contactIconContainer}>
                  <Mail size={18} color={colors.primary} />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>{t("instructor.profile.email")}</Text>
                  <Text style={styles.contactText}>{studentEmail || "-"}</Text>
                </View>
                {studentEmail && (
                  <Animated.View
                    style={[styles.copyIconContainer, { transform: [{ scale: emailCopyAnim }] }]}
                  >
                    {copiedField === "email" ? (
                      <CheckCircle size={16} color={colors.success} />
                    ) : (
                      <Copy size={16} color={colors.textSecondary} />
                    )}
                  </Animated.View>
                )}
              </Pressable>
              <View style={styles.contactDivider} />
            </>
          )}
          <View style={styles.contactRow}>
            <View style={styles.contactIconContainer}>
              <Calendar size={18} color={colors.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>{t("instructor.students.enrolled")}</Text>
              <Text style={styles.contactText}>{enrolledDate || "-"}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Personal Info Card */}
        <Animated.View
          style={[
            styles.personalInfoCard,
            {
              opacity: contactCardAnim,
              transform: [{ translateY: contactCardTranslate }],
            },
          ]}
        >
          <Text style={styles.personalInfoCardTitle}>
            {t("instructor.students.personalInfo.title")}
          </Text>

          {/* Date of Birth */}
          <View style={styles.personalInfoRow}>
            <View style={[styles.personalInfoIcon, { backgroundColor: colors.warning + "15" }]}>
              <Cake size={18} color={colors.warning} />
            </View>
            <View style={styles.personalInfoContent}>
              <Text style={styles.personalInfoLabel}>
                {t("instructor.students.personalInfo.dateOfBirth")}
              </Text>
              <Text style={styles.personalInfoValue}>
                {formattedBirthday || t("instructor.students.personalInfo.notProvided")}
              </Text>
            </View>
          </View>

          <View style={styles.personalInfoDivider} />

          {/* Address */}
          <View style={styles.personalInfoRow}>
            <View style={[styles.personalInfoIcon, { backgroundColor: colors.info + "15" }]}>
              <MapPin size={18} color={colors.info} />
            </View>
            <View style={styles.personalInfoContent}>
              <Text style={styles.personalInfoLabel}>
                {t("instructor.students.personalInfo.address")}
              </Text>
              <Text style={styles.personalInfoValue}>
                {formattedAddress || t("instructor.students.personalInfo.notProvided")}
              </Text>
            </View>
          </View>

          <View style={styles.personalInfoDivider} />

          {/* Learning Duration */}
          <View style={styles.personalInfoRow}>
            <View style={[styles.personalInfoIcon, { backgroundColor: colors.success + "15" }]}>
              <Timer size={18} color={colors.success} />
            </View>
            <View style={styles.personalInfoContent}>
              <Text style={styles.personalInfoLabel}>
                {t("instructor.students.personalInfo.learningDuration")}
              </Text>
              <Text style={styles.personalInfoValue}>
                {learningDuration || t("instructor.students.personalInfo.notProvided")}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Performance Summary Card */}
        <Animated.View
          style={[
            styles.performanceCard,
            {
              opacity: contactCardAnim,
              transform: [{ translateY: contactCardTranslate }],
            },
          ]}
        >
          <Text style={styles.performanceCardTitle}>
            {t("instructor.students.performanceSummary.title")}
          </Text>

          {/* License Class */}
          <View style={styles.performanceRow}>
            <View style={[styles.performanceIcon, { backgroundColor: colors.primary + "15" }]}>
              <Award size={18} color={colors.primary} />
            </View>
            <View style={styles.performanceInfo}>
              <Text style={styles.performanceLabel}>
                {student.classes && student.classes.length > 1
                  ? t("instructor.students.performanceSummary.licenseClasses")
                  : t("instructor.students.performanceSummary.licenseClass")}
              </Text>
              <View style={styles.licenseBadges}>
                {student.classes && student.classes.length > 0 ? (
                  student.classes.map((cls) => (
                    <View key={cls.id} style={styles.licenseBadge}>
                      <Text style={styles.licenseBadgeText}>{cls.name}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.performanceValueMuted}>
                    {t("instructor.students.performanceSummary.noClassAssigned")}
                  </Text>
                )}
              </View>
            </View>
          </View>

          <View style={styles.performanceDivider} />

          {/* Theory Exam */}
          {(() => {
            // Find the latest theory exam
            const theoryExam = student.exams?.find((e) => e.exam_type === "THEORY");

            // Determine status and styling
            let examColor = colors.textSecondary;
            let examBgColor = colors.border;
            let examStatus = t("instructor.students.performanceSummary.examStatus.notScheduled");

            if (theoryExam) {
              if (theoryExam.result === "PASSED") {
                examColor = colors.success;
                examBgColor = colors.success + "15";
                examStatus = t("instructor.students.performanceSummary.examStatus.passed");
              } else if (theoryExam.result === "FAILED") {
                examColor = colors.error;
                examBgColor = colors.error + "15";
                examStatus = t("instructor.students.performanceSummary.examStatus.failed");
              } else {
                // Scheduled but not yet taken
                examColor = colors.info;
                examBgColor = colors.info + "15";
                const scheduledDate = format(parseISO(theoryExam.scheduled_date), "d. MMM yyyy", {
                  locale: dateLocale,
                });
                examStatus = t("instructor.students.performanceSummary.examStatus.scheduled", {
                  date: scheduledDate,
                });
              }
            }

            return (
              <View style={styles.performanceRow}>
                <View style={[styles.performanceIcon, { backgroundColor: examBgColor }]}>
                  <BookOpen size={18} color={examColor} />
                </View>
                <View style={styles.performanceInfo}>
                  <Text style={styles.performanceLabel}>
                    {t("instructor.students.performanceSummary.theoryExam")}
                  </Text>
                  <View style={[styles.examStatusBadge, { backgroundColor: examBgColor }]}>
                    <Text style={[styles.examStatusText, { color: examColor }]}>{examStatus}</Text>
                  </View>
                </View>
              </View>
            );
          })()}

          <View style={styles.performanceDivider} />

          {/* Practical Exam */}
          {(() => {
            // Find the latest practical exam
            const practicalExam = student.exams?.find((e) => e.exam_type === "PRACTICAL");

            // Determine status and styling
            let examColor = colors.textSecondary;
            let examBgColor = colors.border;
            let examStatus = t("instructor.students.performanceSummary.examStatus.notScheduled");

            if (practicalExam) {
              if (practicalExam.result === "PASSED") {
                examColor = colors.success;
                examBgColor = colors.success + "15";
                examStatus = t("instructor.students.performanceSummary.examStatus.passed");
              } else if (practicalExam.result === "FAILED") {
                examColor = colors.error;
                examBgColor = colors.error + "15";
                examStatus = t("instructor.students.performanceSummary.examStatus.failed");
              } else {
                // Scheduled but not yet taken
                examColor = colors.info;
                examBgColor = colors.info + "15";
                const scheduledDate = format(
                  parseISO(practicalExam.scheduled_date),
                  "d. MMM yyyy",
                  {
                    locale: dateLocale,
                  }
                );
                examStatus = t("instructor.students.performanceSummary.examStatus.scheduled", {
                  date: scheduledDate,
                });
              }
            }

            return (
              <View style={styles.performanceRow}>
                <View style={[styles.performanceIcon, { backgroundColor: examBgColor }]}>
                  <Car size={18} color={examColor} />
                </View>
                <View style={styles.performanceInfo}>
                  <Text style={styles.performanceLabel}>
                    {t("instructor.students.performanceSummary.practicalExam")}
                  </Text>
                  <View style={[styles.examStatusBadge, { backgroundColor: examBgColor }]}>
                    <Text style={[styles.examStatusText, { color: examColor }]}>{examStatus}</Text>
                  </View>
                </View>
              </View>
            );
          })()}

          <View style={styles.performanceDivider} />

          {/* Payment Status */}
          {(() => {
            // Parse balance - can be string, number, or null
            const balanceValue =
              student.balance !== null && student.balance !== undefined
                ? typeof student.balance === "string"
                  ? parseFloat(student.balance)
                  : student.balance
                : 0;

            // Negative balance = owes money, Positive balance = credit
            const hasOutstandingBalance = balanceValue < 0;
            const hasCredit = balanceValue > 0;
            const paymentColor = hasOutstandingBalance
              ? colors.error
              : hasCredit
                ? colors.info
                : colors.success;

            // Format currency
            const formatCurrency = (amount: number) =>
              new Intl.NumberFormat("de-DE", {
                style: "currency",
                currency: "EUR",
              }).format(Math.abs(amount));

            return (
              <View style={styles.performanceRow}>
                <View style={[styles.performanceIcon, { backgroundColor: paymentColor + "15" }]}>
                  <Wallet size={18} color={paymentColor} />
                </View>
                <View style={styles.performanceInfo}>
                  <Text style={styles.performanceLabel}>
                    {t("instructor.students.performanceSummary.paymentStatus")}
                  </Text>
                  <View style={[styles.examStatusBadge, { backgroundColor: paymentColor + "15" }]}>
                    <Text style={[styles.examStatusText, { color: paymentColor }]}>
                      {hasOutstandingBalance
                        ? t("instructor.students.performanceSummary.payment.outstanding", {
                            amount: formatCurrency(balanceValue),
                          })
                        : hasCredit
                          ? t("instructor.students.performanceSummary.payment.overpaid", {
                              amount: formatCurrency(balanceValue),
                            })
                          : t("instructor.students.performanceSummary.payment.noBalance")}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })()}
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
                <Text style={styles.progressHoursLarge}>{completedHours}</Text>{" "}
                {t("instructor.students.ofHours", { total: totalHours })}
              </Text>
              <Text style={styles.progressRemaining}>
                {remainingHours} {t("instructor.students.hoursRemaining")}
              </Text>
              {nextLessonInfo.date ? (
                <View style={styles.nextLessonInfo}>
                  <Calendar size={14} color={colors.textSecondary} />
                  <Text style={styles.nextLessonText}>
                    {t("instructor.students.nextLesson")}: {nextLessonInfo.date},{" "}
                    {nextLessonInfo.time}
                  </Text>
                </View>
              ) : (
                <View style={styles.nextLessonInfo}>
                  <Calendar size={14} color={colors.textSecondary} />
                  <Text style={styles.nextLessonText}>{t("instructor.students.noNextLesson")}</Text>
                </View>
              )}
            </View>
          </View>
        </Animated.View>

        {/* Regulatory Status Card */}
        {classBreakdowns.length > 0 &&
          (regulatoryStatus ? (
            <RegulatoryStatusCard
              status={regulatoryStatus}
              className={classBreakdowns[selectedClassIndex]?.className}
              style={styles.regulatoryCard}
            />
          ) : isRegulatoryLoading ? (
            <View style={styles.regulatoryCard}>
              <RegulatoryStatusCardSkeleton />
            </View>
          ) : null)}

        {/* Training Progress Card */}
        <Animated.View
          style={[
            styles.trainingProgressCard,
            {
              opacity: progressCardAnim,
              transform: [{ translateY: progressCardTranslate }],
            },
          ]}
        >
          {/* Header */}
          <View style={styles.trainingProgressHeader}>
            <Text style={styles.trainingProgressTitle}>
              {t("instructor.students.trainingProgress.title")}
            </Text>
            <View style={styles.trainingOverallBadge}>
              <Text style={styles.trainingOverallText}>{trainingOverallProgress}%</Text>
            </View>
          </View>

          {/* Class Selector Tabs */}
          {classBreakdowns.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.classTabsContainer}
              contentContainerStyle={styles.classTabsContent}
            >
              {classBreakdowns.map((cls, index) => {
                const isSelected = selectedClassIndex === index;
                const classComplete = cls.overallProgress >= 100;
                return (
                  <Pressable
                    key={cls.classId}
                    style={[styles.classTab, isSelected && styles.classTabSelected]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      LayoutAnimation.configureNext({
                        duration: 250,
                        update: { type: LayoutAnimation.Types.spring, springDamping: 0.85 },
                      });
                      setSelectedClassIndex(index);
                    }}
                  >
                    <Text style={[styles.classTabText, isSelected && styles.classTabTextSelected]}>
                      {cls.className}
                    </Text>
                    {isSelected && (
                      <View
                        style={[
                          styles.classStatusBadge,
                          { backgroundColor: getStatusColor(classComplete) + "20" },
                        ]}
                      >
                        <Text
                          style={[styles.classStatusText, { color: getStatusColor(classComplete) }]}
                        >
                          {cls.overallProgress}%
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {/* Training Breakdown for Selected Class */}
          {classBreakdowns.length > 0 ? (
            <View style={styles.trainingList}>
              {(() => {
                const selectedClass = classBreakdowns[selectedClassIndex] || classBreakdowns[0];
                if (!selectedClass || selectedClass.entries.length === 0) {
                  return (
                    <View style={styles.trainingEmptyState}>
                      <Text style={styles.trainingEmptyText}>
                        {t("instructor.students.trainingProgress.noData")}
                      </Text>
                    </View>
                  );
                }

                return selectedClass.entries.map((entry) => {
                  // Skip entries with 0 mandatory hours
                  if (entry.mandatoryHours === 0) return null;

                  const statusColor = getStatusColor(entry.isComplete);

                  return (
                    <View key={entry.id} style={styles.trainingRow}>
                      {/* Top Row: Status Dot + Name + Hours */}
                      <View style={styles.trainingRowTop}>
                        <View style={styles.trainingRowLeft}>
                          <View
                            style={[styles.trainingStatusDot, { backgroundColor: statusColor }]}
                          />
                          <Text style={styles.trainingTypeName}>{entry.typeName}</Text>
                        </View>
                        <Text style={styles.trainingHours}>
                          {entry.completedHours}/{entry.mandatoryHours}h
                        </Text>
                      </View>

                      {/* Full Width Animated Progress Bar */}
                      <View style={styles.trainingProgressBar}>
                        <AnimatedProgressBar
                          progress={entry.progress}
                          color={statusColor}
                          height={8}
                          borderRadius={4}
                        />
                      </View>
                    </View>
                  );
                });
              })()}
            </View>
          ) : isProgressLoading ? (
            <View style={styles.trainingEmptyState}>
              <Text style={styles.trainingEmptyText}>{t("common.loading")}</Text>
            </View>
          ) : (
            <View style={styles.trainingEmptyState}>
              <Text style={styles.trainingEmptyText}>
                {t("instructor.students.trainingProgress.noData")}
              </Text>
            </View>
          )}

          {/* Summary Stats Row */}
          {classBreakdowns.length > 0 &&
            (() => {
              const selectedClass = classBreakdowns[selectedClassIndex] || classBreakdowns[0];
              if (!selectedClass) return null;

              const classComplete = selectedClass.overallProgress >= 100;

              return (
                <View style={styles.trainingSummaryRow}>
                  <View style={styles.trainingSummaryItem}>
                    <Text style={styles.trainingSummaryValue}>{selectedClass.totalCompleted}h</Text>
                    <Text style={styles.trainingSummaryLabel}>
                      {t("instructor.students.trainingProgress.completed")}
                    </Text>
                  </View>
                  <View style={styles.trainingSummaryDivider} />
                  <View style={styles.trainingSummaryItem}>
                    <Text style={styles.trainingSummaryValue}>{selectedClass.totalMandatory}h</Text>
                    <Text style={styles.trainingSummaryLabel}>
                      {t("instructor.students.trainingProgress.mandatory")}
                    </Text>
                  </View>
                  <View style={styles.trainingSummaryDivider} />
                  <View style={styles.trainingSummaryItem}>
                    <Text
                      style={[
                        styles.trainingSummaryValue,
                        {
                          color: getStatusColor(classComplete),
                        },
                      ]}
                    >
                      {selectedClass.overallProgress}%
                    </Text>
                    <Text style={styles.trainingSummaryLabel}>
                      {t("instructor.students.trainingProgress.progress")}
                    </Text>
                  </View>
                </View>
              );
            })()}
        </Animated.View>

        {/* Attendance Statistics Card */}
        <Animated.View
          style={[
            styles.attendanceCard,
            {
              opacity: progressCardAnim,
              transform: [{ translateY: progressCardTranslate }],
            },
          ]}
        >
          <View style={styles.attendanceHeader}>
            <BarChart3 size={20} color={colors.primary} />
            <Text style={styles.attendanceCardTitle}>
              {t("instructor.students.attendanceStats.title")}
            </Text>
          </View>

          {/* Attendance Rate Bar */}
          <View style={styles.attendanceRateSection}>
            <View style={styles.attendanceRateHeader}>
              <Text style={styles.attendanceRateLabel}>
                {t("instructor.students.attendanceStats.attendanceRate")}
              </Text>
              <Text
                style={[
                  styles.attendanceRateValue,
                  {
                    color:
                      attendanceStats.attendanceRate >= 80
                        ? colors.success
                        : attendanceStats.attendanceRate >= 60
                          ? colors.warning
                          : colors.error,
                  },
                ]}
              >
                {attendanceStats.attendanceRate}%
              </Text>
            </View>
            <View style={styles.attendanceProgressBar}>
              <View
                style={[
                  styles.attendanceProgressFill,
                  {
                    width: `${attendanceStats.attendanceRate}%`,
                    backgroundColor:
                      attendanceStats.attendanceRate >= 80
                        ? colors.success
                        : attendanceStats.attendanceRate >= 60
                          ? colors.warning
                          : colors.error,
                  },
                ]}
              />
            </View>
          </View>

          {/* Stats Grid */}
          <View style={styles.attendanceGrid}>
            {/* Completed */}
            <View style={styles.attendanceStat}>
              <View style={[styles.attendanceStatIcon, { backgroundColor: colors.success + "15" }]}>
                <CheckCircle size={18} color={colors.success} />
              </View>
              <Text style={styles.attendanceStatValue}>{attendanceStats.completedLessons}</Text>
              <Text style={styles.attendanceStatLabel}>
                {t("instructor.students.attendanceStats.completed")}
              </Text>
            </View>

            {/* Cancelled */}
            <View style={styles.attendanceStat}>
              <View style={[styles.attendanceStatIcon, { backgroundColor: colors.warning + "15" }]}>
                <XCircle size={18} color={colors.warning} />
              </View>
              <Text style={styles.attendanceStatValue}>{attendanceStats.cancelledLessons}</Text>
              <Text style={styles.attendanceStatLabel}>
                {t("instructor.students.attendanceStats.cancelled")}
              </Text>
            </View>

            {/* No-Shows */}
            <View style={styles.attendanceStat}>
              <View style={[styles.attendanceStatIcon, { backgroundColor: colors.error + "15" }]}>
                <UserX size={18} color={colors.error} />
              </View>
              <Text style={styles.attendanceStatValue}>{attendanceStats.noShowLessons}</Text>
              <Text style={styles.attendanceStatLabel}>
                {t("instructor.students.attendanceStats.noShows")}
              </Text>
            </View>

            {/* Total */}
            <View style={styles.attendanceStat}>
              <View style={[styles.attendanceStatIcon, { backgroundColor: colors.primary + "15" }]}>
                <Calendar size={18} color={colors.primary} />
              </View>
              <Text style={styles.attendanceStatValue}>{attendanceStats.totalLessons}</Text>
              <Text style={styles.attendanceStatLabel}>
                {t("instructor.students.attendanceStats.total")}
              </Text>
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
              {isLessonsLoading ? (
                // Show loading skeleton for lessons
                <View style={styles.emptyLessons}>
                  <Skeleton width={200} height={16} borderRadius={8} />
                </View>
              ) : studentLessons.length === 0 ? (
                <View style={styles.emptyLessons}>
                  <Text style={styles.emptyLessonsText}>
                    {t("instructor.students.noLessonsYet")}
                  </Text>
                </View>
              ) : (
                studentLessons.map((lesson) => (
                  <Pressable
                    key={lesson.id}
                    style={styles.lessonItem}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push(`/(instructor)/lessons/${lesson.id}`);
                    }}
                  >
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
                          <HtmlContent
                            content={lesson.notes}
                            fontSize={13}
                            lineHeight={1.4}
                            textStyle={styles.lessonNotesText}
                          />
                        </View>
                      )}
                    </View>
                  </Pressable>
                ))
              )}
            </View>
          )}

          {activeTab === "adk" && (
            <View style={styles.lessonsContainer}>
              {/* ADK Overall Stats */}
              {isAdkLoading ? (
                <View style={styles.emptyLessons}>
                  <Skeleton width={200} height={16} borderRadius={8} />
                </View>
              ) : adkProgress ? (
                <>
                  {/* Summary Card */}
                  <View style={styles.adkSummaryCard}>
                    <View style={styles.adkSummaryRow}>
                      <View style={styles.adkSummaryItem}>
                        <Text style={styles.adkSummaryValue}>
                          {adkProgress.totalTopicsPracticed}/{adkProgress.totalTopics}
                        </Text>
                        <Text style={styles.adkSummaryLabel}>{t("adk.progress.practiced")}</Text>
                      </View>
                      <View style={styles.adkSummaryItem}>
                        <AdkStarRating rating={adkProgress.overallAverageRating} />
                        <Text style={[styles.adkSummaryLabel, { marginTop: 4 }]}>
                          {t("adk.progress.average")}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Stages / GFA Toggle */}
                  <View style={styles.adkTabRow}>
                    <Pressable
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setAdkShowGfa(false);
                      }}
                      style={[styles.adkTab, !adkShowGfa && styles.adkTabActive]}
                    >
                      <Text style={[styles.adkTabText, !adkShowGfa && styles.adkTabTextActive]}>
                        {t("adk.progress.allStages")}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        setAdkShowGfa(true);
                      }}
                      style={[styles.adkTab, adkShowGfa && styles.adkTabActive]}
                    >
                      <Text style={[styles.adkTabText, adkShowGfa && styles.adkTabTextActive]}>
                        {t("adk.grundfahraufgaben.title")}
                      </Text>
                    </Pressable>
                  </View>

                  {/* Stages or GFA Content — key forces remount for clean animations */}
                  <View key={adkShowGfa ? "gfa" : "stages"}>
                    {!adkShowGfa ? (
                      adkProgress.stages.map((stage, idx) => (
                        <AdkStageCard
                          key={stage.stage}
                          stage={stage}
                          index={idx}
                          expanded={expandedStages[stage.stage] ?? false}
                          onToggle={() => toggleAdkStage(stage.stage)}
                          showNotes
                        />
                      ))
                    ) : (
                      <AdkGfaChecklist checklist={gfaChecklist} isLoading={gfaLoading} />
                    )}
                  </View>

                  {/* View Full ADK Button */}
                  <Pressable
                    style={styles.adkFullButton}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({
                        pathname: "/(instructor)/adk/[studentId]",
                        params: {
                          studentId: id || "",
                          classId: selectedClassId,
                          studentName,
                        },
                      });
                    }}
                  >
                    <Text style={styles.adkFullButtonText}>
                      {t("instructor.students.viewFullAdk")}
                    </Text>
                  </Pressable>
                </>
              ) : (
                <View style={styles.emptyLessons}>
                  <Text style={styles.emptyLessonsText}>{t("adk.progress.noRatingsYet")}</Text>
                </View>
              )}
            </View>
          )}

          {activeTab === "documents" && (
            <View style={styles.documentsContainer}>
              {isDocumentsLoading ? (
                // Loading skeleton for documents
                <View style={styles.documentSkeletonContainer}>
                  {[1, 2, 3].map((i) => (
                    <View key={i} style={styles.documentSkeletonSection}>
                      <Skeleton width={120} height={16} style={{ marginBottom: 12 }} />
                      {[1, 2].map((j) => (
                        <View key={j} style={styles.documentSkeletonCard}>
                          <Skeleton width={40} height={40} borderRadius={20} />
                          <View style={styles.documentSkeletonContent}>
                            <Skeleton width="70%" height={14} style={{ marginBottom: 6 }} />
                            <Skeleton width="50%" height={12} />
                          </View>
                          <Skeleton width={60} height={20} borderRadius={10} />
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ) : (
                <>
                  {/* Required Documents */}
                  {documentsByCategory.required.length > 0 && (
                    <DocumentCategorySection
                      title={t("instructor.students.documentDetails.categories.required")}
                      documents={documentsByCategory.required}
                      onDocumentPress={handleDocumentPress}
                      dateLocale={dateLocale}
                    />
                  )}

                  {/* Training Documents */}
                  {documentsByCategory.training.length > 0 && (
                    <DocumentCategorySection
                      title={t("instructor.students.documentDetails.categories.training")}
                      documents={documentsByCategory.training}
                      onDocumentPress={handleDocumentPress}
                      dateLocale={dateLocale}
                    />
                  )}

                  {/* Exams */}
                  {documentsByCategory.exams.length > 0 && (
                    <DocumentCategorySection
                      title={t("instructor.students.documentDetails.categories.exams")}
                      documents={documentsByCategory.exams}
                      onDocumentPress={handleDocumentPress}
                      dateLocale={dateLocale}
                    />
                  )}

                  {/* Administrative */}
                  {documentsByCategory.administrative.length > 0 && (
                    <DocumentCategorySection
                      title={t("instructor.students.documentDetails.categories.administrative")}
                      documents={documentsByCategory.administrative}
                      onDocumentPress={handleDocumentPress}
                      dateLocale={dateLocale}
                    />
                  )}
                </>
              )}
            </View>
          )}

          {activeTab === "notes" && (
            <View style={styles.notesContainer}>
              {/* Notes Header - only show if there are notes and not in edit mode */}
              {notes.length > 0 && !isAddingNote && !editingNote && (
                <View style={styles.notesHeader}>
                  <Text style={styles.notesHeaderTitle}>
                    {notes.length}{" "}
                    {notes.length === 1
                      ? t("instructor.students.notesSection.note")
                      : t("instructor.students.notesSection.notes")}
                  </Text>
                </View>
              )}

              {/* Loading State */}
              {isNotesLoading ? (
                <View style={styles.notesList}>
                  {[1, 2, 3].map((i) => (
                    <View key={i} style={styles.noteSkeletonItem}>
                      <View style={styles.noteSkeletonHeader}>
                        <Skeleton width={32} height={32} borderRadius={16} />
                        <View style={{ flex: 1, gap: 4 }}>
                          <SkeletonText width={120} height={14} />
                          <SkeletonText width={80} height={12} />
                        </View>
                      </View>
                      <View style={styles.noteSkeletonContent}>
                        <SkeletonText width="100%" height={14} />
                        <SkeletonText width="80%" height={14} />
                      </View>
                    </View>
                  ))}
                </View>
              ) : notes.length === 0 ? (
                /* Empty State */
                <View style={styles.emptyNotes}>
                  <View style={styles.emptyNotesIcon}>
                    <StickyNote size={28} color={colors.primary} />
                  </View>
                  <Text style={styles.emptyNotesTitle}>
                    {t("instructor.students.notesSection.noNotes")}
                  </Text>
                  <Text style={styles.emptyNotesDescription}>
                    {t("instructor.students.notesSection.noNotesDescription")}
                  </Text>
                </View>
              ) : (
                /* Notes List */
                <View style={styles.notesList}>
                  {notes.map((note) => (
                    <NoteItem
                      key={note.id}
                      note={note}
                      canModify={canModify(note)}
                      onEdit={() => {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        setEditingNote(note);
                        setNoteContent(note.content);
                        setIsAddingNote(false);
                      }}
                      onDelete={() => handleDeleteNote(note.id)}
                      isDeleting={isDeleting && deletingNoteId === note.id}
                      dateLocale={dateLocale}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
        </Animated.View>

        {/* Bottom Action Button - inside ScrollView to scroll with content */}
        <View style={styles.bottomAction}>
          <Button
            title={t("instructor.students.planNewLesson")}
            onPress={handleScheduleLesson}
            fullWidth
            leftIcon={<Calendar size={18} color="#FFFFFF" />}
          />
        </View>
      </BlurredHeaderScreen>

      {/* Note Input Bottom Sheet */}
      <BottomSheet
        visible={isAddingNote || !!editingNote}
        onClose={() => {
          setIsAddingNote(false);
          setEditingNote(null);
          setNoteContent("");
        }}
        title={
          editingNote
            ? t("instructor.students.notesSection.editNote")
            : t("instructor.students.notesSection.addNoteTitle")
        }
        footer={
          <Button
            title={t("instructor.students.notesSection.save")}
            loading={isCreating || isUpdating}
            onPress={async () => {
              if (!noteContent.trim()) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              const wasEditing = !!editingNote;
              try {
                if (editingNote) {
                  await updateNote(editingNote.id, noteContent.trim());
                } else {
                  await createNote(noteContent.trim());
                }
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                // Close BottomSheet first
                setIsAddingNote(false);
                setEditingNote(null);
                setNoteContent("");
                // Wait for BottomSheet Modal to fully close (280ms animation + buffer)
                // Then use InteractionManager to ensure all pending work is done
                setTimeout(() => {
                  InteractionManager.runAfterInteractions(() => {
                    showSuccess({
                      title: t("common.success"),
                      message: wasEditing
                        ? t("instructor.students.notesSection.noteUpdated")
                        : t("instructor.students.notesSection.noteCreated"),
                    });
                  });
                }, 400);
              } catch (error) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
                const fallbackKey = wasEditing
                  ? "instructor.students.notesSection.errorUpdating"
                  : "instructor.students.notesSection.errorCreating";
                const errorMessage = error instanceof Error ? error.message : t(fallbackKey);
                // Close BottomSheet first
                setIsAddingNote(false);
                setEditingNote(null);
                setNoteContent("");
                setTimeout(() => {
                  InteractionManager.runAfterInteractions(() => {
                    showError({ title: t("common.error"), message: errorMessage });
                  });
                }, 400);
              }
            }}
            disabled={!noteContent.trim() || isCreating || isUpdating}
            fullWidth
          />
        }
      >
        <TextInput
          style={styles.noteSheetInput}
          placeholder={t("instructor.students.notesSection.placeholder")}
          placeholderTextColor={colors.textTertiary}
          multiline
          value={noteContent}
          onChangeText={setNoteContent}
        />
      </BottomSheet>

      <FeedbackModalComponent />
      <ConfirmationModalComponent />
    </>
  );
}

const useScreenStyles = createThemedStyles((colors) => ({
  scrollContent: {
    paddingBottom: 92,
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
  copyIconContainer: {
    padding: 8,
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

  // Personal Info Card
  personalInfoCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  personalInfoCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  personalInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 4,
  },
  personalInfoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  personalInfoContent: {
    flex: 1,
  },
  personalInfoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  personalInfoValue: {
    fontSize: 15,
    color: colors.text,
    fontWeight: "500",
  },
  personalInfoDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
    marginLeft: 54,
  },

  // Performance Summary Card
  performanceCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  performanceCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 16,
  },
  performanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 4,
  },
  performanceIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  performanceInfo: {
    flex: 1,
  },
  performanceLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  performanceValueMuted: {
    fontSize: 14,
    color: colors.textTertiary,
    fontStyle: "italic",
  },
  performanceDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
    marginLeft: 54,
  },
  licenseBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  licenseBadge: {
    backgroundColor: colors.primary + "15",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  licenseBadgeText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
  },
  examStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  examStatusText: {
    fontSize: 13,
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

  // Regulatory Status Card
  regulatoryCard: {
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

  // Training Progress Card
  trainingProgressCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  trainingProgressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  trainingProgressTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  trainingOverallBadge: {
    backgroundColor: colors.primary + "15",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  trainingOverallText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.primary,
  },

  // Class Tabs
  classTabsContainer: {
    marginBottom: 16,
    marginHorizontal: -4,
  },
  classTabsContent: {
    paddingHorizontal: 4,
    gap: 8,
  },
  classTab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.background,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  classTabSelected: {
    backgroundColor: colors.primary + "15",
  },
  classTabText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  classTabTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  classStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  classStatusText: {
    fontSize: 12,
    fontWeight: "600",
  },

  // Training List
  trainingList: {
    gap: 16,
  },
  trainingRow: {
    gap: 10,
  },
  trainingRowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  trainingRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  trainingStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  trainingTypeName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  trainingHours: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  trainingProgressBar: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: 4,
    overflow: "hidden",
  },
  trainingProgressFill: {
    height: "100%",
    borderRadius: 4,
  },

  // Training Empty State
  trainingEmptyState: {
    padding: 20,
    alignItems: "center",
  },
  trainingEmptyText: {
    fontSize: 13,
    color: colors.textSecondary,
  },

  // Training Summary Row
  trainingSummaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  trainingSummaryItem: {
    alignItems: "center",
    flex: 1,
  },
  trainingSummaryValue: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },
  trainingSummaryLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  trainingSummaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },

  // Attendance Statistics Card
  attendanceCard: {
    backgroundColor: colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  attendanceHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  attendanceCardTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
  },
  attendanceRateSection: {
    marginBottom: 16,
  },
  attendanceRateHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  attendanceRateLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textSecondary,
  },
  attendanceRateValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  attendanceProgressBar: {
    height: 10,
    backgroundColor: colors.border,
    borderRadius: 5,
    overflow: "hidden",
  },
  attendanceProgressFill: {
    height: "100%",
    borderRadius: 5,
  },
  attendanceGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  attendanceStat: {
    alignItems: "center",
    flex: 1,
  },
  attendanceStatIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  attendanceStatValue: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  attendanceStatLabel: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.textSecondary,
    textAlign: "center",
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

  // Documents Tab
  documentsContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },

  // Document Skeleton Loading
  documentSkeletonContainer: {
    gap: 20,
  },
  documentSkeletonSection: {
    gap: 8,
  },
  documentSkeletonCard: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  documentSkeletonContent: {
    flex: 1,
  },

  // Document Category
  documentCategory: {
    marginBottom: 20,
  },
  documentCategoryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  documentCategoryTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  documentMissingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  documentMissingText: {
    fontSize: 12,
    fontWeight: "600",
  },
  documentCategoryContent: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  documentDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: 68,
  },

  // Document Item
  documentItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
  },
  documentItemPressed: {
    backgroundColor: colors.background,
  },
  documentIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  documentContent: {
    flex: 1,
  },
  documentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  documentName: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  documentStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  documentStatusText: {
    fontSize: 11,
    fontWeight: "600",
  },
  documentDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  documentExpiryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  documentExpiryText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  documentUploadedText: {
    fontSize: 11,
    color: colors.textTertiary,
    marginTop: 4,
  },
  documentAction: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },

  // Notes Tab
  notesContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  notesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  notesHeaderTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  addNoteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: colors.primary,
  },
  addNoteButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  notesList: {
    gap: 12,
  },
  noteItem: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  noteHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  noteAuthor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  noteAuthorInfo: {
    flex: 1,
  },
  noteAuthorName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  noteTime: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  noteActions: {
    flexDirection: "row",
    gap: 4,
  },
  noteActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  noteContent: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 22,
  },
  noteItemPressed: {
    opacity: 0.7,
  },
  noteEditHint: {
    padding: 8,
  },
  noteSwipeAction: {
    justifyContent: "center",
    alignItems: "center",
  },
  noteSwipeButton: {
    width: 70,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    marginLeft: 8,
  },
  noteDeleteButton: {
    backgroundColor: colors.error,
  },
  emptyNotes: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 32,
  },
  emptyNotesIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary + "15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyNotesTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 8,
  },
  emptyNotesDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 20,
  },
  // Note Input Modal
  noteInputContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  noteInputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 12,
  },
  noteTextInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    minHeight: 120,
    textAlignVertical: "top",
  },
  noteInputActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 14,
  },
  noteInputCancel: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.background,
  },
  noteInputCancelText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  noteInputSave: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.primary,
  },
  noteInputSaveDisabled: {
    opacity: 0.5,
  },
  noteInputSaveText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  // Note Skeleton
  noteSkeletonItem: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  noteSkeletonHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  noteSkeletonContent: {
    gap: 6,
  },

  // Bottom Action
  bottomAction: {
    marginTop: 0,
    marginHorizontal: 16,
    marginBottom: 16,
  },

  // Note Sheet Input
  noteSheetInput: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    minHeight: 150,
    textAlignVertical: "top",
  },

  // ADK Tab Styles
  adkSummaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  adkSummaryRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  adkSummaryItem: {
    alignItems: "center",
    flex: 1,
  },
  adkSummaryValue: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
  },
  adkSummaryLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  adkTabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  adkTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  adkTabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  adkTabText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  adkTabTextActive: {
    color: colors.textInverse,
  },
  adkFullButton: {
    marginTop: 16,
    marginBottom: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.primary + "10",
    borderWidth: 1,
    borderColor: colors.primary + "30",
    alignItems: "center",
  },
  adkFullButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.primary,
  },
}));
