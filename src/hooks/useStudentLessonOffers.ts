/**
 * useStudentLessonOffers Hook
 * Fetches and manages lesson offers for students
 *
 * Features:
 * - Fetches pending lesson offers from instructors
 * - Provides accept/decline mutations with cache invalidation
 * - Separate count query for efficient badge updates
 */

import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  getStudentLessonOffers,
  getStudentLessonOffersCount,
  acceptLessonOffer,
  declineLessonOffer,
} from "@/api/booking.api";
import { lessonOfferQueryKeys, bookingQueryKeys, type LessonOffer } from "@/types/booking";

/** Configuration options for the hook */
interface UseStudentLessonOffersOptions {
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

/** Return type with full offer management capabilities */
interface UseStudentLessonOffersResult {
  /** List of pending lesson offers */
  offers: LessonOffer[];
  /** Total count of pending offers */
  count: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch all data */
  refetch: () => Promise<void>;
  /** Accept a lesson offer by ID */
  accept: (offerId: string) => Promise<void>;
  /** Decline a lesson offer with optional reason */
  decline: (offerId: string, reason?: string) => Promise<void>;
  /** Whether an accept mutation is in progress */
  isAccepting: boolean;
  /** Whether a decline mutation is in progress */
  isDeclining: boolean;
}

/** Stale time for queries (2 minutes - data is fresh, no refetch needed) */
const STALE_TIME = 2 * 60 * 1000;

/** Garbage collection time (10 minutes - keep in cache for quick navigation) */
const GC_TIME = 10 * 60 * 1000;

/**
 * Hook for fetching and managing student lesson offers
 *
 * @example
 * ```tsx
 * const { offers, accept, decline, isAccepting } = useStudentLessonOffers();
 *
 * // Accept an offer
 * await accept(offer.id);
 *
 * // Decline with reason
 * await decline(offer.id, "Schedule conflict");
 * ```
 */
export function useStudentLessonOffers(
  options: UseStudentLessonOffersOptions = {}
): UseStudentLessonOffersResult {
  const { enabled = true } = options;
  const queryClient = useQueryClient();

  // Fetch lesson offers list
  // Uses stale-while-revalidate: show cached data immediately, refetch in background
  const offersQuery = useQuery({
    queryKey: lessonOfferQueryKeys.list(),
    queryFn: getStudentLessonOffers,
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  // Fetch count separately for efficient badge updates
  const countQuery = useQuery({
    queryKey: lessonOfferQueryKeys.count(),
    queryFn: async () => {
      const response = await getStudentLessonOffersCount();
      return response.count;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  // Cache invalidation helper
  const invalidateOfferQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: lessonOfferQueryKeys.all });
    queryClient.invalidateQueries({ queryKey: bookingQueryKeys.all });
  }, [queryClient]);

  // Accept mutation - haptics handled by consuming component
  const acceptMutation = useMutation({
    mutationFn: acceptLessonOffer,
    onSuccess: invalidateOfferQueries,
  });

  // Decline mutation
  const declineMutation = useMutation({
    mutationFn: ({ offerId, reason }: { offerId: string; reason?: string }) =>
      declineLessonOffer(offerId, reason ? { reason } : undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: lessonOfferQueryKeys.all });
    },
  });

  // Extract offers array with stable reference
  const offers = useMemo(() => offersQuery.data?.data ?? [], [offersQuery.data]);

  // Count from dedicated query or fall back to list count
  const count = countQuery.data ?? offersQuery.data?.count ?? 0;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await Promise.all([offersQuery.refetch(), countQuery.refetch()]);
  }, [offersQuery, countQuery]);

  // Stable accept function
  const accept = useCallback(
    async (offerId: string) => {
      await acceptMutation.mutateAsync(offerId);
    },
    [acceptMutation]
  );

  // Stable decline function
  const decline = useCallback(
    async (offerId: string, reason?: string) => {
      await declineMutation.mutateAsync({ offerId, reason });
    },
    [declineMutation]
  );

  return {
    offers,
    count,
    isLoading: offersQuery.isLoading,
    isFetching: offersQuery.isFetching,
    error: offersQuery.error as Error | null,
    refetch,
    accept,
    decline,
    isAccepting: acceptMutation.isPending,
    isDeclining: declineMutation.isPending,
  };
}

/**
 * Hook to get just the count of pending offers (for badges)
 */
export function useStudentLessonOffersCount(enabled = true): {
  count: number;
  isLoading: boolean;
  refetch: () => void;
} {
  const query = useQuery({
    queryKey: lessonOfferQueryKeys.count(),
    queryFn: async () => {
      const response = await getStudentLessonOffersCount();
      return response.count;
    },
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: 0,
  });

  return {
    count: query.data ?? 0,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export default useStudentLessonOffers;
