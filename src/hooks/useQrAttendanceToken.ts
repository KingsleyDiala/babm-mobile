/**
 * useQrAttendanceToken Hook
 * Polls the backend for a rotating QR attendance token.
 * The token refreshes every 25 seconds (before the 30s server expiry).
 */

import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { getQrAttendanceToken, type QrTokenResponse } from "@/api/attendance.api";

const REFRESH_INTERVAL_MS = 25_000; // Refetch 5s before 30s expiry

interface UseQrAttendanceTokenResult {
  /** The full QR data string: babm://attendance?lessonId=...&token=... */
  qrData: string | null;
  /** Raw token response */
  tokenData: QrTokenResponse | null;
  /** Whether the first token is loading */
  isLoading: boolean;
  /** Error if token fetch failed */
  error: Error | null;
  /** Seconds until next refresh */
  secondsUntilRefresh: number;
}

export function useQrAttendanceToken(
  lessonId: string,
  enabled: boolean
): UseQrAttendanceTokenResult {
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(
    Math.ceil(REFRESH_INTERVAL_MS / 1000)
  );

  const query = useQuery({
    queryKey: ["attendance", "qr-token", lessonId],
    queryFn: () => getQrAttendanceToken(lessonId),
    enabled: enabled && !!lessonId,
    refetchInterval: REFRESH_INTERVAL_MS,
    staleTime: REFRESH_INTERVAL_MS - 2000,
  });

  // Drive countdown from dataUpdatedAt — always in sync with actual refetches.
  // When React Query refetches, dataUpdatedAt changes, this effect restarts,
  // and the countdown resets automatically.
  useEffect(() => {
    if (!enabled || !query.dataUpdatedAt) return;

    const updateCountdown = () => {
      const elapsed = Date.now() - query.dataUpdatedAt;
      const remaining = Math.max(0, Math.ceil((REFRESH_INTERVAL_MS - elapsed) / 1000));
      setSecondsUntilRefresh(remaining);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [enabled, query.dataUpdatedAt]);

  const qrData = query.data
    ? `babm://attendance?lessonId=${encodeURIComponent(lessonId)}&token=${encodeURIComponent(query.data.token)}`
    : null;

  return {
    qrData,
    tokenData: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    secondsUntilRefresh,
  };
}
