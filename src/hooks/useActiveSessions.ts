/**
 * useActiveSessions Hook
 * Fetches and manages active login sessions across devices
 *
 * Features:
 * - Fetches active sessions with device info
 * - Separates current session from other sessions
 * - Provides revoke mutation for ending other sessions
 * - Cache invalidation on mutations
 */

import { useCallback, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { getActiveSessions, revokeSession, type ActiveSession } from "@/api";

// ============================================================
// Query Keys
// ============================================================

export const sessionQueryKeys = {
  all: ["sessions"] as const,
  active: () => [...sessionQueryKeys.all, "active"] as const,
};

// ============================================================
// Types
// ============================================================

/** Return type with session management capabilities */
export interface UseActiveSessionsReturn {
  /** All sessions */
  sessions: ActiveSession[];
  /** Current session (the one making this request) */
  currentSession: ActiveSession | null;
  /** All other sessions (excluding current) */
  otherSessions: ActiveSession[];
  /** Total count of sessions */
  total: number;
  /** Whether loading initial data */
  isLoading: boolean;
  /** Whether fetching data (includes background refetch) */
  isFetching: boolean;
  /** Error if any */
  error: Error | null;
  /** Refetch data */
  refetch: () => Promise<void>;
  /** Revoke (end) a session by ID */
  revoke: (sessionId: string) => Promise<void>;
  /** Whether a revoke mutation is in progress */
  isRevoking: boolean;
  /** The ID of the session currently being revoked */
  revokingSessionId: string | null;
}

// ============================================================
// Constants
// ============================================================

/** Stale time for queries (30 seconds) */
const STALE_TIME = 30_000;

/** Garbage collection time (5 minutes) */
const GC_TIME = 5 * 60 * 1000;

// ============================================================
// Hook
// ============================================================

/**
 * Hook for fetching and managing active sessions
 *
 * @example
 * ```tsx
 * const { currentSession, otherSessions, isLoading, revoke, isRevoking } = useActiveSessions();
 *
 * return (
 *   <View>
 *     {currentSession && <SessionCard session={currentSession} isCurrent />}
 *     {otherSessions.map(session => (
 *       <SessionCard
 *         key={session.id}
 *         session={session}
 *         onRevoke={() => revoke(session.id)}
 *         isRevoking={isRevoking && revokingSessionId === session.id}
 *       />
 *     ))}
 *   </View>
 * );
 * ```
 */
export function useActiveSessions(): UseActiveSessionsReturn {
  const queryClient = useQueryClient();
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);

  // Fetch active sessions
  const sessionsQuery = useQuery({
    queryKey: sessionQueryKeys.active(),
    queryFn: getActiveSessions,
    staleTime: STALE_TIME,
    gcTime: GC_TIME,
    placeholderData: keepPreviousData,
    refetchOnMount: "always",
  });

  // Revoke mutation
  const revokeMutation = useMutation({
    mutationFn: revokeSession,
    onSuccess: () => {
      // Invalidate session queries to refresh the list
      queryClient.invalidateQueries({ queryKey: sessionQueryKeys.all });
    },
  });

  // Extract sessions array with stable reference
  const sessions = useMemo(() => sessionsQuery.data?.sessions ?? [], [sessionsQuery.data]);

  // Separate current session from others
  const currentSession = useMemo(() => sessions.find((s) => s.is_current) ?? null, [sessions]);

  const otherSessions = useMemo(() => sessions.filter((s) => !s.is_current), [sessions]);

  // Total count
  const total = sessionsQuery.data?.total ?? 0;

  // Stable refetch function
  const refetch = useCallback(async () => {
    await sessionsQuery.refetch();
  }, [sessionsQuery]);

  // Stable revoke function
  const revoke = useCallback(
    async (sessionId: string) => {
      setRevokingSessionId(sessionId);
      try {
        await revokeMutation.mutateAsync(sessionId);
      } finally {
        setRevokingSessionId(null);
      }
    },
    [revokeMutation]
  );

  return {
    sessions,
    currentSession,
    otherSessions,
    total,
    isLoading: sessionsQuery.isLoading,
    isFetching: sessionsQuery.isFetching,
    error: sessionsQuery.error as Error | null,
    refetch,
    revoke,
    isRevoking: revokeMutation.isPending,
    revokingSessionId,
  };
}

export default useActiveSessions;
