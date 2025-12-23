/**
 * Animation Utilities
 * Provides uniform animation configurations across the app
 *
 * IMPORTANT: All entrance animations should use STAGGER_DELAY between items
 * and ENTRANCE_DURATION for the animation duration. This creates a consistent
 * feel across the entire app.
 */

import { Animated, Easing } from "react-native";

// Standard animation durations (in ms)
export const ANIMATION_DURATION = {
  instant: 100,
  fast: 200,
  normal: 300,
  slow: 400,
  splash: 500,
  entrance: 400, // Standard entrance animation duration
} as const;

// Stagger delay between items in entrance animations (in ms)
export const STAGGER_DELAY = 150;

// Standard easing curves
export const ANIMATION_EASING = {
  standard: Easing.bezier(0.4, 0.0, 0.2, 1), // Material Design standard
  decelerate: Easing.bezier(0.0, 0.0, 0.2, 1), // Entering elements
  accelerate: Easing.bezier(0.4, 0.0, 1, 1), // Exiting elements
  sharp: Easing.bezier(0.4, 0.0, 0.6, 1), // Quick transitions
  bounce: Easing.bezier(0.68, -0.55, 0.265, 1.55), // Playful bounce
} as const;

// Standard scale values
export const SCALE = {
  pressed: 0.97,
  normal: 1,
  expanded: 1.02,
} as const;

/**
 * Creates a fade animation
 */
export const createFadeAnimation = (
  animatedValue: Animated.Value,
  toValue: number,
  duration: number = ANIMATION_DURATION.normal,
  easing: (value: number) => number = ANIMATION_EASING.standard
) => {
  return Animated.timing(animatedValue, {
    toValue,
    duration,
    easing,
    useNativeDriver: true,
  });
};

/**
 * Creates a scale animation
 */
export const createScaleAnimation = (
  animatedValue: Animated.Value,
  toValue: number,
  duration: number = ANIMATION_DURATION.fast,
  easing: (value: number) => number = ANIMATION_EASING.standard
) => {
  return Animated.timing(animatedValue, {
    toValue,
    duration,
    easing,
    useNativeDriver: true,
  });
};

/**
 * Creates a slide animation (translateY)
 */
export const createSlideAnimation = (
  animatedValue: Animated.Value,
  toValue: number,
  duration: number = ANIMATION_DURATION.normal,
  easing: (value: number) => number = ANIMATION_EASING.decelerate
) => {
  return Animated.timing(animatedValue, {
    toValue,
    duration,
    easing,
    useNativeDriver: true,
  });
};

/**
 * Creates a spring animation
 */
export const createSpringAnimation = (
  animatedValue: Animated.Value,
  toValue: number,
  config?: Partial<Animated.SpringAnimationConfig>
) => {
  return Animated.spring(animatedValue, {
    toValue,
    friction: 8,
    tension: 100,
    useNativeDriver: true,
    ...config,
  });
};

/**
 * Creates a staggered animation for lists
 */
export const createStaggeredAnimation = (
  animations: Animated.CompositeAnimation[],
  staggerDelay: number = 50
) => {
  return Animated.stagger(staggerDelay, animations);
};

/**
 * Creates entrance animation for a component
 * Combines fade in and slide up
 */
export const createEntranceAnimation = (
  fadeValue: Animated.Value,
  translateValue: Animated.Value,
  delay: number = 0,
  duration: number = ANIMATION_DURATION.normal
) => {
  return Animated.parallel([
    Animated.timing(fadeValue, {
      toValue: 1,
      duration,
      delay,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }),
    Animated.timing(translateValue, {
      toValue: 0,
      duration,
      delay,
      easing: ANIMATION_EASING.decelerate,
      useNativeDriver: true,
    }),
  ]);
};

/**
 * Creates exit animation for a component
 * Combines fade out and slide down
 */
export const createExitAnimation = (
  fadeValue: Animated.Value,
  translateValue: Animated.Value,
  duration: number = ANIMATION_DURATION.normal
) => {
  return Animated.parallel([
    Animated.timing(fadeValue, {
      toValue: 0,
      duration,
      easing: ANIMATION_EASING.accelerate,
      useNativeDriver: true,
    }),
    Animated.timing(translateValue, {
      toValue: 20,
      duration,
      easing: ANIMATION_EASING.accelerate,
      useNativeDriver: true,
    }),
  ]);
};

/**
 * Press animation helper - scales down on press
 */
export const animatePress = (scaleValue: Animated.Value, pressed: boolean) => {
  createScaleAnimation(
    scaleValue,
    pressed ? SCALE.pressed : SCALE.normal,
    ANIMATION_DURATION.instant
  ).start();
};

/**
 * Focus animation helper - for input fields
 */
export const animateFocus = (
  scaleValue: Animated.Value,
  borderValue: Animated.Value,
  focused: boolean
) => {
  Animated.parallel([
    createScaleAnimation(scaleValue, focused ? 1.01 : 1, ANIMATION_DURATION.fast),
    Animated.timing(borderValue, {
      toValue: focused ? 1 : 0,
      duration: ANIMATION_DURATION.fast,
      easing: ANIMATION_EASING.standard,
      useNativeDriver: false, // Border width can't use native driver
    }),
  ]).start();
};
