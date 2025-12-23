/**
 * useStaggeredAnimation Hook
 * Creates staggered fade-in animations for multiple elements
 */

import { useRef, useEffect } from "react";
import { Animated } from "react-native";
import { ANIMATION_DURATION, STAGGER_DELAY } from "@/utils/animations";

interface StaggeredAnimationOptions {
  /** Number of elements to animate */
  count: number;
  /** Custom stagger delay between elements (ms) */
  staggerDelay?: number;
  /** Custom animation duration (ms) */
  duration?: number;
  /** Whether to auto-start the animation */
  autoStart?: boolean;
}

interface StaggeredAnimationResult {
  /** Array of animated values (one per element) */
  animations: Animated.Value[];
  /** Function to start the animation */
  start: () => void;
  /** Function to reset all animations to initial state */
  reset: () => void;
}

/**
 * Hook for creating staggered entrance animations
 *
 * @example
 * const { animations } = useStaggeredAnimation({ count: 3 });
 * // Use animations[0], animations[1], animations[2] for opacity
 */
export function useStaggeredAnimation({
  count,
  staggerDelay = STAGGER_DELAY,
  duration = ANIMATION_DURATION.entrance,
  autoStart = true,
}: StaggeredAnimationOptions): StaggeredAnimationResult {
  // Create array of animated values
  const animatedValues = useRef<Animated.Value[]>(
    Array.from({ length: count }, () => new Animated.Value(0))
  ).current;

  const start = () => {
    const animations = animatedValues.map((anim, index) =>
      Animated.timing(anim, {
        toValue: 1,
        duration,
        delay: staggerDelay * index,
        useNativeDriver: true,
      })
    );

    Animated.parallel(animations).start();
  };

  const reset = () => {
    animatedValues.forEach((anim) => anim.setValue(0));
  };

  useEffect(() => {
    if (autoStart) {
      start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    animations: animatedValues,
    start,
    reset,
  };
}
