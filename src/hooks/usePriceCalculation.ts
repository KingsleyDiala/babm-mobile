/**
 * usePriceCalculation Hook
 * Calculates lesson price and retrieves cancellation policy
 * Supports both product_id (preferred) and lesson_type (deprecated) lookup
 */

import { useQuery } from "@tanstack/react-query";

import { bookingApi } from "@/api/booking.api";
import type { LessonType, CalculatePriceInput, PriceBreakdown } from "@/types/booking";

interface UsePriceCalculationOptions {
  /** Product ID for direct price lookup (preferred) */
  productId?: string | null;
  /** Lesson type (deprecated - use productId instead) */
  lessonType?: LessonType | null;
  /** Duration in minutes */
  durationMinutes: number;
  /** Class ID (optional - uses first class if not provided) */
  classId?: string;
  /** Whether to enable the query */
  enabled?: boolean;
}

interface UsePriceCalculationResult {
  /** Price breakdown data */
  priceData: PriceBreakdown | null;
  /** Total calculated price */
  totalPrice: number | null;
  /** Unit price per training unit */
  unitPrice: number | null;
  /** Cancellation policy */
  cancellationPolicy: {
    freeCancellationHours: number;
    lateCancellationFeePercentage: number;
  } | null;
  /** Whether the query is loading (initial load) */
  isLoading: boolean;
  /** Whether a request is in-flight (including refetches) */
  isFetching: boolean;
  /** Query error */
  error: Error | null;
}

/**
 * Hook to calculate lesson price and retrieve cancellation policy
 * Use productId for reliable price lookup (preferred over lessonType)
 */
export function usePriceCalculation({
  productId,
  lessonType,
  durationMinutes,
  classId,
  enabled = true,
}: UsePriceCalculationOptions): UsePriceCalculationResult {
  // Use productId if available, otherwise fall back to lessonType
  const hasValidLookup = !!productId || !!lessonType;

  const query = useQuery({
    queryKey: ["priceCalculation", productId, lessonType, durationMinutes, classId],
    queryFn: async () => {
      if (!hasValidLookup || durationMinutes <= 0) {
        throw new Error("Invalid parameters");
      }

      const input: CalculatePriceInput = {
        product_id: productId || undefined,
        lesson_type: !productId ? lessonType || undefined : undefined, // Only use lesson_type as fallback
        duration_minutes: durationMinutes,
        class_id: classId,
      };

      return bookingApi.calculatePrice(input);
    },
    enabled: enabled && hasValidLookup && durationMinutes > 0,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  });

  const priceData = query.data || null;

  const cancellationPolicy = priceData?.cancellation_policy
    ? {
        freeCancellationHours: priceData.cancellation_policy.free_cancellation_hours,
        lateCancellationFeePercentage:
          priceData.cancellation_policy.late_cancellation_fee_percentage,
      }
    : null;

  return {
    priceData,
    totalPrice: priceData?.total_price ?? null,
    unitPrice: priceData?.unit_price ?? null,
    cancellationPolicy,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error as Error | null,
  };
}
