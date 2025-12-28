/**
 * useAvailableLessonTypes Hook
 * Fetches available lesson types from the student's price list
 * Returns products with their IDs for direct price calculation
 *
 * Note: THEORY lesson types are excluded as theory is managed by admin
 * via TrainingCourse, not individual student bookings.
 */

import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";

import { bookingApi } from "@/api/booking.api";
import { getErrorMessage } from "@/api";
import type { AvailableLessonTypeFromApi, SelectedProduct } from "@/types/booking";

/** Categories to exclude from student booking (managed by admin) */
const EXCLUDED_CATEGORIES = ["THEORY"];

// Query keys
export const availableLessonTypesQueryKeys = {
  all: ["availableLessonTypes"] as const,
  list: (classId?: string) => [...availableLessonTypesQueryKeys.all, classId ?? "default"] as const,
};

export interface UseAvailableLessonTypesOptions {
  /** Class ID to filter lesson types (optional - uses first class if not provided) */
  classId?: string;
  /** Whether the query is enabled */
  enabled?: boolean;
}

export interface UseAvailableLessonTypesReturn {
  /** List of available lesson types from price list */
  lessonTypes: AvailableLessonTypeFromApi[];
  /** Whether lesson types are loading */
  isLoading: boolean;
  /** Whether lesson types are being refetched */
  isFetching: boolean;
  /** Error message if fetch failed */
  error: string | null;
  /** Whether there was an error */
  isError: boolean;
  /** Refetch lesson types */
  refetch: () => void;
  /** Convert API response to SelectedProduct format */
  toSelectedProduct: (lessonType: AvailableLessonTypeFromApi) => SelectedProduct;
  /** Get lesson type by ID */
  getById: (id: string) => AvailableLessonTypeFromApi | undefined;
  /** Get lesson types by category */
  getByCategory: (category: string) => AvailableLessonTypeFromApi[];
}

/**
 * Hook for fetching available lesson types from student's price list
 * Returns products with their IDs (product_id) for direct price calculation
 *
 * @example
 * ```tsx
 * function LessonTypeSelector() {
 *   const { lessonTypes, isLoading, toSelectedProduct } = useAvailableLessonTypes();
 *
 *   if (isLoading) return <LoadingSpinner />;
 *
 *   return (
 *     <View>
 *       {lessonTypes.map(type => (
 *         <LessonTypeCard
 *           key={type.id}
 *           name={type.name}
 *           category={type.category}
 *           pricePerUnit={type.price_per_unit}
 *           onPress={() => selectProduct(toSelectedProduct(type))}
 *         />
 *       ))}
 *     </View>
 *   );
 * }
 * ```
 */
export function useAvailableLessonTypes({
  classId,
  enabled = true,
}: UseAvailableLessonTypesOptions = {}): UseAvailableLessonTypesReturn {
  const {
    data: allLessonTypes = [],
    isLoading,
    isFetching,
    error: queryError,
    isError,
    refetch: refetchQuery,
  } = useQuery({
    queryKey: availableLessonTypesQueryKeys.list(classId),
    queryFn: async () => {
      return await bookingApi.getAvailableLessonTypes(classId);
    },
    enabled,
    retry: 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Filter out excluded categories (THEORY is managed by admin via TrainingCourse)
  const lessonTypes = useMemo(
    () => allLessonTypes.filter((type) => !EXCLUDED_CATEGORIES.includes(type.category)),
    [allLessonTypes]
  );

  const refetch = useCallback(() => {
    refetchQuery();
  }, [refetchQuery]);

  /**
   * Convert API response to SelectedProduct format for booking state
   */
  const toSelectedProduct = useCallback(
    (lessonType: AvailableLessonTypeFromApi): SelectedProduct => ({
      id: lessonType.id,
      name: lessonType.name,
      category: lessonType.category,
      pricePerUnit: lessonType.price_per_unit,
    }),
    []
  );

  /**
   * Get lesson type by ID
   */
  const getById = useCallback(
    (id: string): AvailableLessonTypeFromApi | undefined => {
      return lessonTypes.find((type: AvailableLessonTypeFromApi) => type.id === id);
    },
    [lessonTypes]
  );

  /**
   * Get lesson types by category
   */
  const getByCategory = useCallback(
    (category: string): AvailableLessonTypeFromApi[] => {
      return lessonTypes.filter((type: AvailableLessonTypeFromApi) => type.category === category);
    },
    [lessonTypes]
  );

  const error = queryError ? getErrorMessage(queryError) : null;

  return {
    lessonTypes,
    isLoading,
    isFetching,
    error,
    isError,
    refetch,
    toSelectedProduct,
    getById,
    getByCategory,
  };
}

export default useAvailableLessonTypes;
