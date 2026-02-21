/**
 * useStudentClassesProgress Hook
 * Fetches student's training progress grouped by class
 * Matches the admin panel's training progress widget
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { getStudentProfile } from "@/api/student.api";
import type { TrainingProgress } from "@/types/student";
import { useTranslation } from "@/i18n";

// ============================================================
// Types
// ============================================================

/** Single training entry (one row in the progress table) */
export interface TrainingEntry {
  id: string;
  type: string;
  typeName: string;
  mandatoryHours: number;
  completedHours: number;
  progress: number;
  isComplete: boolean;
  classId: string;
}

/** Training breakdown for a specific class */
export interface ClassTrainingBreakdown {
  classId: string;
  className: string;
  entries: TrainingEntry[];
  totalMandatory: number;
  totalCompleted: number;
  overallProgress: number;
  isArchived: boolean;
}

export interface UseStudentClassesProgressOptions {
  /** Student ID to fetch progress for */
  studentId: string;
  /** Whether to enable the query */
  enabled?: boolean;
}

export interface UseStudentClassesProgressReturn {
  /** Training breakdown per class */
  classBreakdowns: ClassTrainingBreakdown[];
  /** Whether loading */
  isLoading: boolean;
  /** Whether fetching (including background refresh) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch function */
  refetch: () => Promise<void>;
  /** Get localized training type name */
  getTypeName: (type: string) => string;
  /** Get status color based on completion */
  getStatusColor: (isComplete: boolean) => string;
  /** Check if completed meets or exceeds mandatory */
  isComplete: (completed: number, mandatory: number) => boolean;
  /** Overall progress across all classes */
  overallProgress: number;
  /** Total classes count */
  totalClasses: number;
}

// Query keys
export const studentClassesProgressQueryKeys = {
  all: ["student", "training", "progress"] as const,
  byStudent: (studentId: string) => [...studentClassesProgressQueryKeys.all, studentId] as const,
};

// ============================================================
// Helper: Training type labels (German)
// ============================================================

const TRAINING_TYPE_LABELS: Record<string, { de: string; en: string }> = {
  THEORY: { de: "Theorie", en: "Theory" },
  PRACTICAL: { de: "Praktische Übung", en: "Practical Training" },
  SPECIAL_HIGHWAY: { de: "Autobahnfahrt", en: "Highway Drive" },
  SPECIAL_RURAL: { de: "Überlandfahrt", en: "Rural Drive" },
  SPECIAL_NIGHT: { de: "Nachtfahrt", en: "Night Drive" },
  SIMULATOR: { de: "Simulator", en: "Simulator" },
  BASIC_DRIVING_TASK: { de: "Grundfahraufgabe", en: "Basic Driving Task" },
  PRACTICE_TYPE1: { de: "Übungsfahrt Typ 1", en: "Practice Type 1" },
  PRACTICE_TYPE2: { de: "Übungsfahrt Typ 2", en: "Practice Type 2" },
  MANUAL_TRANSMISSION: { de: "Schaltgetriebe", en: "Manual Transmission" },
  MANUAL_COMPETENCY: { de: "Schaltkompetenz", en: "Manual Competency" },
  TEST_DRIVE: { de: "Prüfungsfahrt", en: "Test Drive" },
  OBSERVATION: { de: "Beobachtung", en: "Observation" },
  PRACTICAL_EXERCISE: { de: "Praktische Übung", en: "Practical Exercise" },
  EXAM_DRIVE: { de: "Prüfungsfahrt", en: "Exam Drive" },
  NORMAL: { de: "Normalfahrt", en: "Normal Drive" },
  OTHER: { de: "Sonstige", en: "Other" },
  MISSED_LESSON: { de: "Verpasste Stunde", en: "Missed Lesson" },
};

// ============================================================
// Hook
// ============================================================

/**
 * Hook to fetch student training progress grouped by class
 * Works for instructors viewing any student's progress
 *
 * @example
 * ```tsx
 * const { classBreakdowns, isLoading } = useStudentClassesProgress({
 *   studentId: "student-123",
 *   enabled: true,
 * });
 * ```
 */
export function useStudentClassesProgress(
  options: UseStudentClassesProgressOptions
): UseStudentClassesProgressReturn {
  const { locale } = useTranslation();
  const { studentId, enabled = true } = options;

  // Fetch student profile (includes trainings_progress)
  const query = useQuery({
    queryKey: studentClassesProgressQueryKeys.byStudent(studentId),
    queryFn: () => getStudentProfile(studentId),
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Get localized training type name
  const getTypeName = useCallback(
    (type: string): string => {
      const labels = TRAINING_TYPE_LABELS[type?.toUpperCase()];
      if (labels) {
        return labels[locale];
      }
      // Fallback: capitalize and replace underscores
      return type
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/\b\w/g, (c) => c.toUpperCase());
    },
    [locale]
  );

  // Check if completed meets or exceeds mandatory
  const isComplete = useCallback((completed: number, mandatory: number): boolean => {
    if (mandatory === 0) return true;
    return completed >= mandatory;
  }, []);

  // Get status color
  const getStatusColor = useCallback((complete: boolean): string => {
    return complete ? "#2ECC71" : "#3498DB"; // green for complete, blue for in-progress
  }, []);

  // Group training progress by class
  const classBreakdowns = useMemo<ClassTrainingBreakdown[]>(() => {
    const student = query.data;
    if (!student?.trainings_progress || student.trainings_progress.length === 0) {
      return [];
    }

    // Build a class name lookup map from the student's classes array
    const classNameLookup: Record<string, string> = {};
    if (student.classes && student.classes.length > 0) {
      student.classes.forEach((cls) => {
        classNameLookup[cls.id] = cls.name;
      });
    }

    // Group by class_id
    const grouped: Record<string, TrainingProgress[]> = {};
    const classNames: Record<string, string> = {};
    const archivedClasses: Record<string, boolean> = {};

    student.trainings_progress.forEach((progress) => {
      const classId = progress.class_id;
      if (!grouped[classId]) {
        grouped[classId] = [];
        // Try multiple sources for class name:
        // 1. From student.classes lookup
        // 2. From progress.class relation
        // 3. Fallback to numbered label
        const classNumber = Object.keys(grouped).length + 1;
        const fallbackName = locale === "de" ? `Klasse ${classNumber}` : `Class ${classNumber}`;
        classNames[classId] = classNameLookup[classId] || progress.class?.name || fallbackName;
        archivedClasses[classId] = !!progress.archived_at;
      }
      grouped[classId].push(progress);
      // If any entry is not archived, mark class as not archived
      if (!progress.archived_at) {
        archivedClasses[classId] = false;
      }
    });

    // Convert to ClassTrainingBreakdown array
    return Object.entries(grouped)
      .map(([classId, progresses]) => {
        const entries: TrainingEntry[] = progresses
          .filter((p) => !p.archived_at) // Exclude archived entries
          .map((p) => ({
            id: p.id,
            type: p.type || "UNKNOWN",
            typeName: getTypeName(p.type || "UNKNOWN"),
            mandatoryHours: p.mandatory_hours || 0,
            completedHours: p.completed_hours || 0,
            progress:
              p.mandatory_hours > 0
                ? Math.min(Math.round((p.completed_hours / p.mandatory_hours) * 100), 100)
                : 100,
            isComplete: isComplete(p.completed_hours, p.mandatory_hours),
            classId,
          }));

        const totalMandatory = entries.reduce((sum, e) => sum + e.mandatoryHours, 0);
        const totalCompleted = entries.reduce((sum, e) => sum + e.completedHours, 0);

        return {
          classId,
          className: classNames[classId] || (locale === "de" ? "Klasse" : "Class"),
          entries,
          totalMandatory,
          totalCompleted,
          overallProgress:
            totalMandatory > 0
              ? Math.min(Math.round((totalCompleted / totalMandatory) * 100), 100)
              : 100,
          isArchived: archivedClasses[classId] ?? false,
        };
      })
      .filter((b) => !b.isArchived && b.entries.length > 0) // Exclude archived classes and empty ones
      .sort((a, b) => a.className.localeCompare(b.className));
  }, [query.data, getTypeName, isComplete, locale]);

  // Overall progress across all classes
  const overallProgress = useMemo(() => {
    if (classBreakdowns.length === 0) return 0;
    const totalMandatory = classBreakdowns.reduce((sum, b) => sum + b.totalMandatory, 0);
    const totalCompleted = classBreakdowns.reduce((sum, b) => sum + b.totalCompleted, 0);
    if (totalMandatory === 0) return 0;
    return Math.round((totalCompleted / totalMandatory) * 100);
  }, [classBreakdowns]);

  // Stable refetch
  const refetch = useCallback(async () => {
    await query.refetch();
  }, [query]);

  return {
    classBreakdowns,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    refetch,
    getTypeName,
    getStatusColor,
    isComplete,
    overallProgress,
    totalClasses: classBreakdowns.length,
  };
}

export default useStudentClassesProgress;
