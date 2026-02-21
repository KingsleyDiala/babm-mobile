/**
 * useCopyToClipboard Hook
 * Reusable hook for copying text to clipboard with animation and haptic feedback
 */

import { useState, useRef, useCallback, useEffect } from "react";
import { Animated } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";

interface UseCopyToClipboardOptions {
  /** Duration before resetting copied state (ms) */
  resetDelay?: number;
  /** Enable haptic feedback */
  enableHaptics?: boolean;
}

interface UseCopyToClipboardReturn {
  /** Whether content was recently copied */
  isCopied: boolean;
  /** Animated scale value for button animation */
  scaleAnim: Animated.Value;
  /** Animated opacity value for checkmark fade */
  checkAnim: Animated.Value;
  /** Function to copy text to clipboard */
  copyToClipboard: (text: string) => Promise<boolean>;
}

const DEFAULT_RESET_DELAY = 2000;

/**
 * Hook for copying text to clipboard with visual and haptic feedback
 *
 * @example
 * ```tsx
 * const { isCopied, scaleAnim, checkAnim, copyToClipboard } = useCopyToClipboard();
 *
 * const handleCopy = () => {
 *   copyToClipboard("Text to copy");
 * };
 * ```
 */
export function useCopyToClipboard(
  options: UseCopyToClipboardOptions = {}
): UseCopyToClipboardReturn {
  const { resetDelay = DEFAULT_RESET_DELAY, enableHaptics = true } = options;

  const [isCopied, setIsCopied] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const checkAnim = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const copyToClipboard = useCallback(
    async (text: string): Promise<boolean> => {
      if (isCopied) return false;

      try {
        await Clipboard.setStringAsync(text);

        // Trigger success haptic feedback
        if (enableHaptics) {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }

        // Update state
        setIsCopied(true);

        // Scale bounce animation
        Animated.sequence([
          Animated.spring(scaleAnim, {
            toValue: 0.8,
            useNativeDriver: true,
            friction: 5,
            tension: 200,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            useNativeDriver: true,
            friction: 3,
            tension: 100,
          }),
        ]).start();

        // Checkmark fade in
        Animated.timing(checkAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }).start();

        // Clear any existing timeout
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }

        // Reset after delay
        timeoutRef.current = setTimeout(() => {
          setIsCopied(false);
          Animated.timing(checkAnim, {
            toValue: 0,
            duration: 150,
            useNativeDriver: true,
          }).start();
        }, resetDelay);

        return true;
      } catch {
        // Trigger error haptic if copy fails
        if (enableHaptics) {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        }
        return false;
      }
    },
    [isCopied, enableHaptics, scaleAnim, checkAnim, resetDelay]
  );

  // Cleanup timeout on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    isCopied,
    scaleAnim,
    checkAnim,
    copyToClipboard,
  };
}

export type { UseCopyToClipboardOptions, UseCopyToClipboardReturn };
