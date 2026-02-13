/**
 * useStudentSelfSign Hook
 * Handles student self-sign after scanning an attendance QR code.
 */

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { studentSelfSign } from "@/api/attendance.api";

interface UseStudentSelfSignResult {
  /** Execute self-sign */
  selfSign: (lessonId: string, qrToken: string, signatureBase64: string) => Promise<void>;
  /** Whether the self-sign is in progress */
  isPending: boolean;
  /** Whether the self-sign was successful */
  isSuccess: boolean;
  /** Error from the last attempt */
  error: Error | null;
  /** Reset mutation state */
  reset: () => void;
}

export function useStudentSelfSign(): UseStudentSelfSignResult {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({
      lessonId,
      qrToken,
      signatureBase64,
    }: {
      lessonId: string;
      qrToken: string;
      signatureBase64: string;
    }) => studentSelfSign(lessonId, qrToken, signatureBase64),
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 8000),
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Invalidate theory lesson queries so cards reflect signed status immediately
      // Query key starts with ["booking", "theory-lessons", ...] per bookingQueryKeys
      queryClient.invalidateQueries({ queryKey: ["booking", "theory-lessons"] });
      queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const selfSign = useCallback(
    async (lessonId: string, qrToken: string, signatureBase64: string) => {
      await mutation.mutateAsync({ lessonId, qrToken, signatureBase64 });
    },
    [mutation]
  );

  return {
    selfSign,
    isPending: mutation.isPending,
    isSuccess: mutation.isSuccess,
    error: mutation.error as Error | null,
    reset: mutation.reset,
  };
}
