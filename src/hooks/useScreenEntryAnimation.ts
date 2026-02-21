/**
 * useScreenEntryAnimation Hook
 * Creates a quick bottom-to-top popup animation for screen entry
 * Provides uniform entrance animation across all tab screens
 */

import { useRef, useEffect, useMemo, useCallback } from "react";
import { Animated, ViewStyle } from "react-native";

interface ScreenEntryAnimationOptions {
  /** Number of sections to animate (staggered) */
  sectionCount?: number;
  /** Delay between sections in ms (default: 60) */
  staggerDelay?: number;
  /** Animation duration in ms (default: 300) */
  duration?: number;
  /** Translation distance in pixels (default: 30) */
  translateY?: number;
  /** Whether to auto-start (default: true) */
  autoStart?: boolean;
}

interface ScreenEntryAnimationResult {
  /** Get animated style for a section by index */
  getAnimatedStyle: (index: number) => Animated.WithAnimatedObject<ViewStyle>;
  /** Start the animation manually */
  start: () => void;
  /** Reset animation to initial state */
  reset: () => void;
  /** Raw animated values for custom usage */
  animations: Animated.Value[];
}

/**
 * Hook for creating uniform screen entry animations
 * Each section fades in and slides up from bottom with staggered timing
 *
 * @example
 * const { getAnimatedStyle } = useScreenEntryAnimation({ sectionCount: 3 });
 *
 * return (
 *   <View>
 *     <Animated.View style={getAnimatedStyle(0)}>Header</Animated.View>
 *     <Animated.View style={getAnimatedStyle(1)}>Content</Animated.View>
 *     <Animated.View style={getAnimatedStyle(2)}>Footer</Animated.View>
 *   </View>
 * );
 */
export function useScreenEntryAnimation({
  sectionCount = 3,
  staggerDelay = 60,
  duration = 300,
  translateY = 30,
  autoStart = true,
}: ScreenEntryAnimationOptions = {}): ScreenEntryAnimationResult {
  // Create array of animated values (one per section)
  const animatedValues = useRef<Animated.Value[]>(
    Array.from({ length: sectionCount }, () => new Animated.Value(0))
  ).current;

  // Track if animation has already started to prevent double-animation
  const hasStarted = useRef(false);

  const start = useCallback(() => {
    const animations = animatedValues.map((anim, index) =>
      Animated.timing(anim, {
        toValue: 1,
        duration,
        delay: staggerDelay * index,
        useNativeDriver: true,
      })
    );

    Animated.parallel(animations).start();
  }, [animatedValues, duration, staggerDelay]);

  const reset = useCallback(() => {
    animatedValues.forEach((anim) => anim.setValue(0));
    hasStarted.current = false;
  }, [animatedValues]);

  useEffect(() => {
    if (autoStart && !hasStarted.current) {
      hasStarted.current = true;
      start();
    }
  }, [autoStart, start]);

  // Memoize the getAnimatedStyle function
  const getAnimatedStyle = useMemo(() => {
    return (index: number): Animated.WithAnimatedObject<ViewStyle> => {
      // Ensure we have a valid animated value, fallback to first or create a static value
      const anim = animatedValues[index] ?? animatedValues[0] ?? new Animated.Value(1);
      return {
        opacity: anim,
        transform: [
          {
            translateY: anim.interpolate({
              inputRange: [0, 1],
              outputRange: [translateY, 0],
            }),
          },
        ],
      };
    };
  }, [animatedValues, translateY]);

  return {
    getAnimatedStyle,
    start,
    reset,
    animations: animatedValues,
  };
}

export default useScreenEntryAnimation;
