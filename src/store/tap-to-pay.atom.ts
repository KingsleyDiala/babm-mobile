/**
 * Tap to Pay State Atoms
 * Jotai atoms for Tap to Pay onboarding state
 */

import { atomWithStorage, createJSONStorage } from "jotai/utils";
import AsyncStorage from "@react-native-async-storage/async-storage";

const booleanStorage = createJSONStorage<boolean>(() => AsyncStorage);

/**
 * Tracks whether the instructor has completed the Tap to Pay onboarding wizard
 * and accepted the Terms & Conditions.
 * Persisted in AsyncStorage so it survives app restarts.
 */
export const tapToPayOnboardingCompletedAtom = atomWithStorage<boolean>(
  "tap-to-pay-onboarding-completed",
  false,
  booleanStorage
);

/**
 * Tracks whether the one-time TTPOi launch notification has been shown.
 * Persisted so the instructor only sees it once.
 */
export const tapToPayNotificationShownAtom = atomWithStorage<boolean>(
  "tap-to-pay-notification-shown",
  false,
  booleanStorage
);
