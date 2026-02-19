/**
 * useCompleteOnboarding Hook
 * Calls the server endpoint to mark onboarding as completed,
 * then updates local auth state so layouts react immediately.
 */

import { useCallback, useState } from "react";
import { useSetAtom } from "jotai";
import { setAuthUserAtom, type AuthUser } from "@/store/auth.atom";
import { useAuth } from "./useAuth";
import { completeOnboardingWizard } from "@/api";
import { tokenManager } from "@/api/token-manager";
import { logger } from "@/utils/logger";

export function useCompleteOnboarding() {
  const { user } = useAuth();
  const setAuthUser = useSetAtom(setAuthUserAtom);
  const [isCompleting, setIsCompleting] = useState(false);

  const completeOnboarding = useCallback(async () => {
    if (!user) return;

    setIsCompleting(true);
    const now = new Date().toISOString();

    try {
      await completeOnboardingWizard();
    } catch (error) {
      logger.error("Failed to complete onboarding on server", { context: { error } });
      // Continue anyway — mark locally so the user isn't blocked
    }

    // Update local auth state immediately
    const updatedUser: AuthUser = {
      ...user,
      onboardingCompletedAt: now,
    };
    setAuthUser(updatedUser);

    // Also update secure store so session restoration picks it up
    const storedData = await tokenManager.getUserData();
    if (storedData) {
      await tokenManager.setUserData({
        ...storedData,
        onboardingCompletedAt: now,
      });
    }

    setIsCompleting(false);
  }, [user, setAuthUser]);

  return { completeOnboarding, isCompleting };
}
