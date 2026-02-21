/**
 * useAvailableLessonTypesForStudent Hook
 * Fetches available lesson types from a student's price list (for instructors)
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";

import { bookingApi } from "@/api/booking.api";
import type { AvailableLessonTypeFromApi, SelectedProduct, LessonType } from "@/types/booking";

export interface UseAvailableLessonTypesForStudentOptions {
  /** Student ID to fetch lesson types for */
  studentId?: string | null;
  /** Class ID to filter by (optional) */
  classId?: string;
  /** Whether to enable the query */
  enabled?: boolean;
}

export interface UseAvailableLessonTypesForStudentReturn {
  /** Available lesson types from student's price list */
  lessonTypes: AvailableLessonTypeFromApi[];
  /** Whether the query is loading */
  isLoading: boolean;
  /** Whether a request is in-flight */
  isFetching: boolean;
  /** Query error */
  error: Error | null;
  /** Convert API lesson type to SelectedProduct */
  toSelectedProduct: (lessonType: AvailableLessonTypeFromApi) => SelectedProduct;
  /** Get lesson type by ID */
  getById: (id: string) => AvailableLessonTypeFromApi | undefined;
  /** Get lesson types by category */
  getByCategory: (category: string) => AvailableLessonTypeFromApi[];
  /** Map lesson type enum to product (finds best match by category) */
  mapLessonTypeToProduct: (lessonType: LessonType) => AvailableLessonTypeFromApi | undefined;
}

/** Query keys for instructor lesson types */
export const instructorLessonTypesQueryKeys = {
  all: ["instructor-lesson-types"] as const,
  forStudent: (studentId: string, classId?: string) =>
    [...instructorLessonTypesQueryKeys.all, studentId, classId] as const,
};

/**
 * Category mapping for LessonType enum to price list categories
 */
const LESSON_TYPE_TO_CATEGORY: Record<LessonType, string[]> = {
  NORMAL: ["PRACTICE"],
  HIGHWAY: ["SPECIAL_TRIP", "PRACTICE"],
  OVERLAND: ["SPECIAL_TRIP", "PRACTICE"],
  NIGHT: ["SPECIAL_TRIP", "PRACTICE"],
  SPECIAL: ["SPECIAL_TRIP", "PRACTICE"],
  EXAM: ["EXAM_PREP", "PRACTICE"],
  THEORY: ["THEORY"],
};

/**
 * Hook to fetch available lesson types for a specific student (for instructors)
 */
export function useAvailableLessonTypesForStudent({
  studentId,
  classId,
  enabled = true,
}: UseAvailableLessonTypesForStudentOptions = {}): UseAvailableLessonTypesForStudentReturn {
  const query = useQuery({
    queryKey: instructorLessonTypesQueryKeys.forStudent(studentId || "", classId),
    queryFn: async () => {
      if (!studentId) {
        throw new Error("Student ID is required");
      }
      return bookingApi.getAvailableLessonTypesForStudent(studentId, classId);
    },
    enabled: enabled && !!studentId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Wrap in useMemo to prevent new array reference on every render
  const lessonTypes = useMemo(() => query.data || [], [query.data]);

  // Convert API lesson type to SelectedProduct format (memoized to prevent unnecessary re-renders)
  const toSelectedProduct = useCallback(
    (lessonType: AvailableLessonTypeFromApi): SelectedProduct => ({
      id: lessonType.id,
      name: lessonType.name,
      category: lessonType.category,
      pricePerUnit: lessonType.price_per_unit,
    }),
    []
  );

  // Get lesson type by ID
  const getById = useCallback(
    (id: string) => lessonTypes.find((lt) => lt.id === id),
    [lessonTypes]
  );

  // Get lesson types by category
  const getByCategory = useCallback(
    (category: string) => lessonTypes.filter((lt) => lt.category === category),
    [lessonTypes]
  );

  // Map LessonType enum to product (finds best match by category)
  const mapLessonTypeToProduct = useCallback(
    (lessonType: LessonType): AvailableLessonTypeFromApi | undefined => {
      const categories = LESSON_TYPE_TO_CATEGORY[lessonType] || ["PRACTICE"];

      // Try each category in order of preference
      for (const category of categories) {
        const matches = lessonTypes.filter((lt) => lt.category === category);
        if (matches.length > 0) {
          // Return first match (could be enhanced with more specific matching)
          return matches[0];
        }
      }

      // Fallback: return first available lesson type
      return lessonTypes[0];
    },
    [lessonTypes]
  );

  return {
    lessonTypes,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
    toSelectedProduct,
    getById,
    getByCategory,
    mapLessonTypeToProduct,
  };
}
