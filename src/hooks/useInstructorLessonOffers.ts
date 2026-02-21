/**
 * useInstructorLessonOffers Hook
 * Fetches and manages lesson offers sent by the instructor
 *
 * Features:
 * - Fetches lesson offers with status counts
 * - Provides status filtering
 * - Provides withdraw mutation for pending offers
 * - Cache invalidation on mutations
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getInstructorLessonOffers, withdrawLessonOffer } from "@/api/booking.api";
import {
  instructorLessonOfferQueryKeys,
  type InstructorLessonOffer,
  type BookingRequestStatus,
} from "@/types/booking";

// ============================================================
// Types
// ============================================================

/** Configuration options for the hook */
export interface UseInstructorLessonOffersOptions {
  /** Optional status filter */
  status?: BookingRequestStatus;
  /** Whether to enable the query (default: true) */
  enabled?: boolean;
}

/** Status counts for offers */
export interface OfferStatusCounts {
  pending: number;
  approved: number;
  rejected: number;
  expired: number;
}

/** Return type with offer management capabilities */
export interface UseInstructorLessonOffersReturn {
  /** List of lesson offers */
  offers: InstructorLessonOffer[];
  /** Total count of offers */
  total: number;
  /** Counts by status */
  counts: OfferStatusCounts;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch data */
  refetch: () => Promise<void>;
  /** Withdraw a pending offer by ID */
  withdraw: (offerId: string) => Promise<void>;
  /** Whether a withdraw mutation is in progress */
  isWithdrawing: boolean;
  /** The ID of the offer currently being withdrawn */
  withdrawingOfferId: string | null;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for queries (2 minutes - data is fresh, no refetch needed) */
const STALE_TIME = 2 * 60 * 1000;

/** Garbage collection time (10 minutes - keep in cache for quick navigation) */
const GC_TIME = 10 * 60 * 1000;

/** Default counts */
const DEFAULT_COUNTS: OfferStatusCounts = {
  pending: 0,
  approved: 0,
  rejected: 0,
  expired: 0,
};

/**
 * Hook for fetching and managing instructor lesson offers
 *
 * @example
 * ```tsx
 * const { offers, counts, isLoading } = useInstructorLessonOffers();
 *
 * // With status filter
 * const { offers } = useInstructorLessonOffers({ status: 'PENDING' });
 * ```
 */
export function useInstructorLessonOffers(
  options: UseInstructorLessonOffersOptions = {}
): UseInstructorLessonOffersReturn {
  const { status, enabled = true } = options;
  const queryClient = useQueryClient();
  const [withdrawingOfferId, setWithdrawingOfferId] = useState<string | null>(null);

  // Fetch lesson offers
  // Uses stale-while-revalidate: show cached data immediately, refetch in background
  const offersQuery = useQuery({
    queryKey: instructorLessonOfferQueryKeys.list(status),
    queryFn: () => getInstructorLessonOffers(status),
    enabled,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
  });

  // Withdraw mutation
  const withdrawMutation = useMutation({
    mutationFn: withdrawLessonOffer,
    onSuccess: () => {
      // Invalidate all instructor lesson offer queries
      queryClient.invalidateQueries({ queryKey: instructorLessonOfferQueryKeys.all });
    },
  });

  // Extract offers array with stable reference
  const offers = useMemo(() => offersQuery.data?.data ?? [], [offersQuery.data]);

  // Extract counts with stable reference
  const counts = useMemo(() => offersQuery.data?.counts ?? DEFAULT_COUNTS, [offersQuery.data]);

  // Total count
  const total = offersQuery.data?.total ?? 0;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await offersQuery.refetch();
  }, [offersQuery]);

  // Stable withdraw function
  const withdraw = useCallback(
    async (offerId: string) => {
      setWithdrawingOfferId(offerId);
      try {
        await withdrawMutation.mutateAsync(offerId);
      } finally {
        setWithdrawingOfferId(null);
      }
    },
    [withdrawMutation]
  );

  return {
    offers,
    total,
    counts,
    isLoading: offersQuery.isLoading,
    isFetching: offersQuery.isFetching,
    error: offersQuery.error as Error | null,
    refetch,
    withdraw,
    isWithdrawing: withdrawMutation.isPending,
    withdrawingOfferId,
  };
}

export default useInstructorLessonOffers;
