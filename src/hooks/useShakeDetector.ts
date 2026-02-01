/**
 * useShakeDetector Hook
 * Detects device shake gestures using the Accelerometer
 * Triggers callback when shake is detected
 */

import { useEffect, useRef, useCallback } from "react";
import { Accelerometer, AccelerometerMeasurement } from "expo-sensors";
import { AppState, AppStateStatus } from "react-native";
import * as Haptics from "expo-haptics";

/** Configuration options for shake detection */
export interface ShakeDetectorOptions {
  /** Minimum acceleration threshold to consider a shake (default: 1.8) */
  threshold?: number;
  /** Time window in ms to detect shake pattern (default: 500) */
  timeWindow?: number;
  /** Minimum number of direction changes to trigger shake (default: 3) */
  minShakes?: number;
  /** Cooldown period in ms before another shake can be detected (default: 2000) */
  cooldown?: number;
  /** Whether shake detection is enabled (default: true) */
  enabled?: boolean;
  /** Callback when shake is detected */
  onShake: () => void;
  /** Whether to trigger haptic feedback on shake (default: true) */
  enableHaptics?: boolean;
}

/** Default configuration values */
const DEFAULT_OPTIONS: Required<Omit<ShakeDetectorOptions, "onShake">> = {
  threshold: 1.8,
  timeWindow: 500,
  minShakes: 3,
  cooldown: 2000,
  enabled: true,
  enableHaptics: true,
};

/**
 * Hook to detect device shake gestures
 *
 * @example
 * ```tsx
 * useShakeDetector({
 *   onShake: () => {
 *     // Show report issue sheet
 *     setShowReportSheet(true);
 *   },
 * });
 * ```
 */
export function useShakeDetector(options: ShakeDetectorOptions): void {
  const {
    threshold = DEFAULT_OPTIONS.threshold,
    timeWindow = DEFAULT_OPTIONS.timeWindow,
    minShakes = DEFAULT_OPTIONS.minShakes,
    cooldown = DEFAULT_OPTIONS.cooldown,
    enabled = DEFAULT_OPTIONS.enabled,
    onShake,
    enableHaptics = DEFAULT_OPTIONS.enableHaptics,
  } = options;

  // Track shake detection state
  const lastShakeTime = useRef<number>(0);
  const shakeCount = useRef<number>(0);
  const lastAcceleration = useRef<number>(0);
  const shakeWindowStart = useRef<number>(0);
  const isSubscribed = useRef<boolean>(false);

  // Stable callback ref
  const onShakeRef = useRef(onShake);
  onShakeRef.current = onShake;

  // Calculate acceleration magnitude
  const calculateMagnitude = useCallback((data: AccelerometerMeasurement): number => {
    const { x, y, z } = data;
    // Remove gravity component (approximately 1g) and calculate total acceleration
    return Math.sqrt(x * x + y * y + z * z) - 1;
  }, []);

  // Handle accelerometer data
  const handleAccelerometerData = useCallback(
    (data: AccelerometerMeasurement) => {
      const now = Date.now();
      const acceleration = calculateMagnitude(data);

      // Check if we're in cooldown period
      if (now - lastShakeTime.current < cooldown) {
        return;
      }

      // Detect significant acceleration change (direction change)
      const accelerationDelta = Math.abs(acceleration - lastAcceleration.current);

      if (accelerationDelta > threshold) {
        // Start new shake window if needed
        if (now - shakeWindowStart.current > timeWindow) {
          shakeWindowStart.current = now;
          shakeCount.current = 0;
        }

        shakeCount.current++;

        // Check if we've detected enough shakes in the time window
        if (shakeCount.current >= minShakes && now - shakeWindowStart.current <= timeWindow) {
          // Shake detected!
          lastShakeTime.current = now;
          shakeCount.current = 0;

          // Trigger haptic feedback
          if (enableHaptics) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          }

          // Call the shake handler
          onShakeRef.current();
        }
      }

      lastAcceleration.current = acceleration;
    },
    [threshold, timeWindow, minShakes, cooldown, calculateMagnitude, enableHaptics]
  );

  // Set up accelerometer subscription
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let subscription: ReturnType<typeof Accelerometer.addListener> | null = null;

    const startListening = async () => {
      try {
        // Check if accelerometer is available
        const isAvailable = await Accelerometer.isAvailableAsync();
        if (!isAvailable) {
          console.warn("Accelerometer is not available on this device");
          return;
        }

        // Set update interval (150ms balances shake detection accuracy with battery life)
        Accelerometer.setUpdateInterval(150);

        // Subscribe to accelerometer data
        subscription = Accelerometer.addListener(handleAccelerometerData);
        isSubscribed.current = true;
      } catch (error) {
        console.error("Failed to start accelerometer:", error);
      }
    };

    const stopListening = () => {
      if (subscription) {
        subscription.remove();
        subscription = null;
      }
      isSubscribed.current = false;
    };

    // Handle app state changes (pause when app is in background)
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === "active" && enabled && !isSubscribed.current) {
        startListening();
      } else if (nextAppState !== "active" && isSubscribed.current) {
        stopListening();
      }
    };

    // Start listening
    startListening();

    // Subscribe to app state changes
    const appStateSubscription = AppState.addEventListener("change", handleAppStateChange);

    // Cleanup
    return () => {
      stopListening();
      appStateSubscription.remove();
    };
  }, [enabled, handleAccelerometerData]);
}

export default useShakeDetector;
