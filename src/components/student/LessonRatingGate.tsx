/**
 * LessonRatingGate Component
 * Wrapper component that shows lesson rating sheet when app comes to foreground
 *
 * Features:
 * - Listens to AppState changes
 * - Shows rating sheet for unrated lessons
 * - Only triggers for students
 * - Debounces foreground events
 */

import { useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { AppState, type AppStateStatus } from "react-native";

import { useAuth, useLessonRating } from "@/hooks";
import { useFeedback } from "@/hooks/useFeedback";
import { useTranslation } from "@/i18n";
import { LessonRatingSheet } from "./LessonRatingSheet";

// =============================================================================
// Types
// =============================================================================

interface LessonRatingGateProps {
  children: ReactNode;
}

// =============================================================================
// Constants
// =============================================================================

/** Delay after coming to foreground before showing rating sheet (ms) */
const FOREGROUND_DELAY = 500;

/** Minimum time between rating prompts (ms) - prevents rapid re-triggers */
const MIN_PROMPT_INTERVAL = 5000;

// =============================================================================
// Component
// =============================================================================

/**
 * Gate component that shows lesson rating sheet when appropriate
 * Wraps children and displays sheet as overlay when there's an unrated lesson
 *
 * @example
 * ```tsx
 * <LessonRatingGate>
 *   <NavigationStack />
 * </LessonRatingGate>
 * ```
 */
export function LessonRatingGate({ children }: LessonRatingGateProps) {
  const { user, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const { showSuccess, showError, FeedbackModalComponent } = useFeedback();
  const {
    unratedLesson,
    hasUnratedLesson,
    submitRating,
    skipRating,
    isSubmitting,
    isSkipping,
    refetch,
  } = useLessonRating();

  // State
  const [isSheetVisible, setIsSheetVisible] = useState(false);

  // Refs for tracking state
  const appState = useRef<AppStateStatus>(AppState.currentState);
  const lastPromptTime = useRef<number>(0);
  const isProcessingRef = useRef(false);

  // Check if current user is a student
  const isStudent = user?.role === "STUDENT";

  // Check if we should show the rating prompt
  const shouldShowPrompt = useCallback(() => {
    if (!isAuthenticated || !isStudent) return false;
    if (!hasUnratedLesson) return false;
    if (isSheetVisible) return false;
    if (isProcessingRef.current) return false;

    // Prevent rapid re-triggers
    const now = Date.now();
    if (now - lastPromptTime.current < MIN_PROMPT_INTERVAL) return false;

    return true;
  }, [isAuthenticated, isStudent, hasUnratedLesson, isSheetVisible]);

  // Show the rating sheet
  const showRatingSheet = useCallback(() => {
    if (!shouldShowPrompt()) return;

    lastPromptTime.current = Date.now();
    setIsSheetVisible(true);
  }, [shouldShowPrompt]);

  // Handle app state changes
  const handleAppStateChange = useCallback(
    (nextAppState: AppStateStatus) => {
      // Check if app is coming to foreground
      if (appState.current.match(/inactive|background/) && nextAppState === "active") {
        // Refetch unrated lesson data
        refetch();

        // Show rating sheet after a short delay
        setTimeout(() => {
          if (shouldShowPrompt()) {
            showRatingSheet();
          }
        }, FOREGROUND_DELAY);
      }

      appState.current = nextAppState;
    },
    [refetch, shouldShowPrompt, showRatingSheet]
  );

  // Subscribe to app state changes
  useEffect(() => {
    const subscription = AppState.addEventListener("change", handleAppStateChange);
    return () => subscription.remove();
  }, [handleAppStateChange]);

  // Check for unrated lesson on initial mount and auth changes
  useEffect(() => {
    if (isAuthenticated && isStudent && hasUnratedLesson && !isSheetVisible) {
      // Small delay to let the app settle
      const timer = setTimeout(() => {
        if (shouldShowPrompt()) {
          showRatingSheet();
        }
      }, FOREGROUND_DELAY);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    isAuthenticated,
    isStudent,
    hasUnratedLesson,
    isSheetVisible,
    shouldShowPrompt,
    showRatingSheet,
  ]);

  // Handle sheet close
  const handleClose = useCallback(() => {
    if (isSubmitting || isSkipping) return;
    setIsSheetVisible(false);
  }, [isSubmitting, isSkipping]);

  // Handle submit rating
  const handleSubmit = useCallback(
    async (rating: number, feedback?: string) => {
      isProcessingRef.current = true;
      try {
        await submitRating({ rating, feedback });
        setIsSheetVisible(false);
        showSuccess({ title: t("common.success"), message: t("rating.success") });
      } catch {
        showError({ title: t("common.error"), message: t("rating.error.submissionFailed") });
      } finally {
        isProcessingRef.current = false;
      }
    },
    [submitRating, t, showSuccess, showError]
  );

  // Handle skip rating
  const handleSkip = useCallback(async () => {
    isProcessingRef.current = true;
    try {
      await skipRating();
      setIsSheetVisible(false);
    } catch {
      // Skip silently - user pressed Later
      setIsSheetVisible(false);
    } finally {
      isProcessingRef.current = false;
    }
  }, [skipRating]);

  return (
    <>
      {children}
      <LessonRatingSheet
        visible={isSheetVisible}
        lesson={unratedLesson}
        onSubmit={handleSubmit}
        onSkip={handleSkip}
        onClose={handleClose}
        isSubmitting={isSubmitting}
        isSkipping={isSkipping}
      />
      <FeedbackModalComponent />
    </>
  );
}

export default LessonRatingGate;
