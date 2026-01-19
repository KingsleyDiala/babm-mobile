/**
 * useStudentProgress Hook
 * Fetches and manages student training progress data from the dedicated endpoint
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { de, enUS } from "date-fns/locale";

import { getStudentProgress } from "@/api/student.api";
import { useAuth } from "./useAuth";
import {
  studentQueryKeys,
  type StudentProgressData,
  type SkillProgress,
  type Milestone,
  type FocusArea,
  type SkillStatus,
  type MilestoneIconType,
} from "@/types/student";
import { useTranslation, getCurrentLocale } from "@/i18n";

// ============================================================
// Types
// ============================================================

export interface UseStudentProgressOptions {
  /** Whether to enable the query */
  enabled?: boolean;
  /** Custom student ID (defaults to current user's entityId) */
  studentId?: string;
}

export interface UseStudentProgressReturn {
  /** Raw progress data from API */
  progressData: StudentProgressData | null;
  /** Overall progress percentage (0-100) */
  overallProgress: number;
  /** Total driving hours completed */
  drivingHours: number;
  /** Total lessons completed */
  lessonsCompleted: number;
  /** Number of skills mastered */
  skillsMastered: number;
  /** Exam readiness percentage (0-100) */
  examReadiness: number;
  /** Skills array with progress */
  skills: SkillProgress[];
  /** Milestones achieved */
  milestones: Milestone[];
  /** Focus areas that need practice */
  focusAreas: FocusArea[];
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching (including background refresh) */
  isFetching: boolean;
  /** Alias for isFetching for backward compatibility */
  isRefetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => Promise<void>;
  /** Get translated skill name */
  getSkillName: (skill: SkillProgress) => string;
  /** Get translated skill status */
  getSkillStatusLabel: (status: SkillStatus) => string;
  /** Get skill status color */
  getSkillStatusColor: (status: SkillStatus) => string;
  /** Get milestone title */
  getMilestoneTitle: (milestone: Milestone) => string;
  /** Get milestone message */
  getMilestoneMessage: (milestone: Milestone) => string;
  /** Format milestone date */
  formatMilestoneDate: (dateStr: string) => string;
  /** Get focus area name */
  getFocusAreaName: (focusArea: FocusArea) => string;
  /** Get progress message based on overall progress */
  getProgressMessage: () => string;
}

// Re-export types for convenience
export type { SkillStatus, SkillProgress, Milestone, FocusArea, MilestoneIconType };

// ============================================================
// Constants
// ============================================================

/** Stale time for the query (5 minutes) */
const STALE_TIME = 1000 * 60 * 5;

/** Skill status colors */
const STATUS_COLORS: Record<SkillStatus, string> = {
  mastered: "#2ECC71", // success/green
  in_progress: "#3498DB", // info/blue
  needs_practice: "#EF4444", // error/red
  not_started: "#95A5A6", // gray
};

// ============================================================
// Hook
// ============================================================

/**
 * Hook to fetch and manage student training progress
 * Uses useAuth to get student ID automatically
 *
 * @example
 * ```tsx
 * const {
 *   overallProgress,
 *   skills,
 *   milestones,
 *   getSkillName,
 * } = useStudentProgress();
 * ```
 */
export function useStudentProgress(
  options: UseStudentProgressOptions = {}
): UseStudentProgressReturn {
  const { t } = useTranslation();
  const { user } = useAuth();
  const locale = getCurrentLocale();
  const dateLocale = useMemo(() => (locale === "de" ? de : enUS), [locale]);

  const studentId = options.studentId ?? user?.entityId ?? "";
  const { enabled = true } = options;

  // Fetch progress data from dedicated endpoint
  const query = useQuery({
    queryKey: studentQueryKeys.progress(studentId),
    queryFn: () => getStudentProgress(studentId),
    enabled: enabled && !!studentId,
    staleTime: STALE_TIME,
  });

  // Memoized data extraction
  const progressData = useMemo(() => query.data ?? null, [query.data]);
  const overallProgress = useMemo(() => progressData?.overallProgress ?? 0, [progressData]);
  const drivingHours = useMemo(() => progressData?.drivingHours ?? 0, [progressData]);
  const lessonsCompleted = useMemo(() => progressData?.lessonsCompleted ?? 0, [progressData]);
  const skillsMastered = useMemo(() => progressData?.skillsMastered ?? 0, [progressData]);
  const examReadiness = useMemo(() => progressData?.examReadiness ?? 0, [progressData]);
  const skills = useMemo(() => progressData?.skills ?? [], [progressData]);
  const milestones = useMemo(() => progressData?.milestones ?? [], [progressData]);
  const focusAreas = useMemo(() => progressData?.focusAreas ?? [], [progressData]);

  // Get translated skill name (skill.name is a translation key)
  const getSkillName = useCallback(
    (skill: SkillProgress): string => {
      return t(skill.name);
    },
    [t]
  );

  // Get translated skill status label
  const getSkillStatusLabel = useCallback(
    (status: SkillStatus): string => {
      const statusKeys: Record<SkillStatus, string> = {
        mastered: "student.progress.mastered",
        in_progress: "student.progress.inProgress",
        needs_practice: "student.progress.needsPractice",
        not_started: "student.progress.notStarted",
      };
      return t(statusKeys[status]);
    },
    [t]
  );

  // Get skill status color
  const getSkillStatusColor = useCallback((status: SkillStatus): string => {
    return STATUS_COLORS[status] ?? STATUS_COLORS.not_started;
  }, []);

  // Get milestone title (milestone.titleKey is a translation key)
  const getMilestoneTitle = useCallback(
    (milestone: Milestone): string => {
      return t(milestone.titleKey);
    },
    [t]
  );

  // Get milestone message (milestone.messageKey is a translation key)
  const getMilestoneMessage = useCallback(
    (milestone: Milestone): string => {
      return t(milestone.messageKey);
    },
    [t]
  );

  // Format milestone date for display
  const formatMilestoneDate = useCallback(
    (dateStr: string): string => {
      try {
        const date = parseISO(dateStr);
        return format(date, "dd. MMM yyyy", { locale: dateLocale });
      } catch {
        return dateStr;
      }
    },
    [dateLocale]
  );

  // Get focus area name (focusArea.name is a translation key)
  const getFocusAreaName = useCallback(
    (focusArea: FocusArea): string => {
      return t(focusArea.name);
    },
    [t]
  );

  // Get progress message based on overall progress
  const getProgressMessage = useCallback((): string => {
    if (overallProgress >= 90) {
      return t("student.progress.almostThere");
    } else if (overallProgress >= 70) {
      return t("student.progress.greatProgress");
    } else if (overallProgress >= 50) {
      return t("student.progress.youreDoingGreat");
    } else if (overallProgress >= 25) {
      return t("student.progress.goodStart");
    } else {
      return t("student.progress.justGettingStarted");
    }
  }, [overallProgress, t]);

  // Stable refetch function
  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    progressData,
    overallProgress,
    drivingHours,
    lessonsCompleted,
    skillsMastered,
    examReadiness,
    skills,
    milestones,
    focusAreas,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isRefetching: query.isFetching, // Alias for backward compatibility
    error: query.error as Error | null,
    refetch,
    getSkillName,
    getSkillStatusLabel,
    getSkillStatusColor,
    getMilestoneTitle,
    getMilestoneMessage,
    formatMilestoneDate,
    getFocusAreaName,
    getProgressMessage,
  };
}

// ============================================================
// Helper exports for use outside the hook
// ============================================================

/**
 * Get icon type color based on milestone type
 */
export function getMilestoneIconColor(iconType: MilestoneIconType): string {
  const colors: Record<MilestoneIconType, string> = {
    car: "#2ECC71", // success/green
    highway: "#3498DB", // info/blue
    moon: "#9B59B6", // purple
    tree: "#27AE60", // green
    book: "#E67E22", // orange
    trophy: "#F1C40F", // gold
  };
  return colors[iconType] ?? "#3498DB";
}

export default useStudentProgress;
