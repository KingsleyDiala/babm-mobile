/**
 * useDebouncePress Hook
 * Prevents double-tap issues by debouncing press events
 * Use this for any navigation or action that shouldn't be triggered multiple times
 */

import { useCallback, useRef } from "react";

export interface UseDebounceOptions {
  /** Delay in milliseconds before allowing another press (default: 500ms) */
  delay?: number;
}

export interface UseDebounceReturn {
  /** Wrap your press handler with this to debounce it */
  debounce: <T extends (...args: unknown[]) => void>(callback: T) => T;
  /** Check if currently debouncing (useful for visual feedback) */
  isDebouncing: () => boolean;
}

/**
 * Hook to prevent double-tap/double-click issues
 *
 * @example
 * ```tsx
 * const { debounce } = useDebouncePress();
 *
 * <Pressable onPress={debounce(() => router.push('/screen'))}>
 *   <Text>Navigate</Text>
 * </Pressable>
 * ```
 */
export function useDebouncePress(options: UseDebounceOptions = {}): UseDebounceReturn {
  const { delay = 500 } = options;
  const lastPressTime = useRef<number>(0);

  const isDebouncing = useCallback(() => {
    return Date.now() - lastPressTime.current < delay;
  }, [delay]);

  const debounce = useCallback(
    <T extends (...args: unknown[]) => void>(callback: T): T => {
      return ((...args: unknown[]) => {
        const now = Date.now();
        if (now - lastPressTime.current >= delay) {
          lastPressTime.current = now;
          callback(...args);
        }
      }) as T;
    },
    [delay]
  );

  return { debounce, isDebouncing };
}

/**
 * Simple debounce function for one-off use cases
 * Creates a new debounced function each call - use useDebouncePress hook for components
 */
let globalLastPressTime = 0;
const GLOBAL_DEBOUNCE_DELAY = 500;

export function debouncePress<T extends (...args: unknown[]) => void>(callback: T): T {
  return ((...args: unknown[]) => {
    const now = Date.now();
    if (now - globalLastPressTime >= GLOBAL_DEBOUNCE_DELAY) {
      globalLastPressTime = now;
      callback(...args);
    }
  }) as T;
}
