/**
 * Shared utilities and types for student components
 * Extracts common patterns to reduce code duplication
 */

import { useRef, useCallback } from "react";
import { Animated } from "react-native";
import { Heart, Eye, Stethoscope, Camera } from "lucide-react-native";
import type { ComplianceDocumentType } from "@/types/compliance-document";

// ============================================================================
// Common Types
// ============================================================================

/**
 * Icon component type for lucide-react-native icons
 */
export type IconComponent = React.ComponentType<{ size: number; color: string }>;

// ============================================================================
// Document Type Icon Mapping
// ============================================================================

/**
 * Icon mapping for compliance document types
 * Shared between ComplianceDocumentCard and ComplianceDocumentPlaceholder
 */
export const COMPLIANCE_DOCUMENT_ICONS: Record<ComplianceDocumentType, IconComponent> = {
  FIRST_AID: Heart,
  EYE_TEST_GROUP1: Eye,
  EYE_TEST_GROUP2: Eye,
  MEDICAL_EXAM: Stethoscope,
  BIOMETRIC_PHOTO: Camera,
};

/**
 * Get icon component for a compliance document type
 * Returns a fallback icon if type is not found
 */
export function getComplianceDocumentIcon(type: ComplianceDocumentType): IconComponent {
  return COMPLIANCE_DOCUMENT_ICONS[type] || Heart;
}

// ============================================================================
// Press Animation Hook
// ============================================================================

/**
 * Animation configuration for press feedback
 */
interface PressAnimationConfig {
  /** Scale value when pressed (default: 0.98) */
  pressedScale?: number;
  /** Scale value when released (default: 1) */
  releasedScale?: number;
}

/**
 * Hook for press animation feedback
 * Provides animated scale value and press handlers
 * @returns scaleAnim, handlePressIn, handlePressOut
 */
export function usePressAnimation(config: PressAnimationConfig = {}) {
  const { pressedScale = 0.98, releasedScale = 1 } = config;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: pressedScale,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim, pressedScale]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: releasedScale,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim, releasedScale]);

  return {
    scaleAnim,
    handlePressIn,
    handlePressOut,
  };
}

// ============================================================================
// Entrance Animation Hook
// ============================================================================

/**
 * Configuration for entrance animation
 */
interface EntranceAnimationConfig {
  /** Delay before animation starts (default: 0) */
  delay?: number;
  /** Initial translateY offset (default: 20) */
  initialOffset?: number;
  /** Spring tension (default: 50) */
  tension?: number;
  /** Spring friction (default: 8) */
  friction?: number;
}

/**
 * Hook for entrance animation (fade in + slide up)
 * Commonly used for staggered list item animations
 * @returns fadeAnim, animated styles
 */
export function useEntranceAnimation(config: EntranceAnimationConfig = {}) {
  const { delay = 0, initialOffset = 20, tension = 50, friction = 8 } = config;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Start animation effect
  const startAnimation = useCallback(() => {
    const timer = setTimeout(() => {
      Animated.spring(fadeAnim, {
        toValue: 1,
        tension,
        friction,
        useNativeDriver: true,
      }).start();
    }, delay);

    return () => clearTimeout(timer);
  }, [fadeAnim, delay, tension, friction]);

  // Computed animated style
  const animatedStyle = {
    opacity: fadeAnim,
    transform: [
      {
        translateY: fadeAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [initialOffset, 0],
        }),
      },
    ],
  };

  return {
    fadeAnim,
    animatedStyle,
    startAnimation,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get initials from first and last name
 * @param firstName - First name
 * @param lastName - Last name
 * @returns Uppercase initials (e.g., "JD" for "John Doe")
 */
export function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

/**
 * Calculate years active from a start date
 * @param activeSince - ISO date string
 * @returns Number of years active, or null if not provided
 */
export function calculateYearsActive(activeSince?: string | null): number | null {
  if (!activeSince) return null;
  const startDate = new Date(activeSince);
  const now = new Date();
  const years = Math.floor((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 365));
  return years > 0 ? years : 1; // At least 1 year if active
}

/**
 * Format a full name from first and last name
 * @param firstName - First name
 * @param lastName - Last name
 * @returns Full name string
 */
export function formatFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`;
}

// ============================================================================
// Badge Variant Mapping
// ============================================================================

/**
 * Lesson status to badge variant mapping
 */
export type BadgeVariant = "primary" | "success" | "error" | "warning" | "default";

/**
 * Get badge variant for a lesson status
 * @param status - Lesson status string
 * @returns Badge variant for styling
 */
export function getStatusBadgeVariant(status: string): BadgeVariant {
  const variants: Record<string, BadgeVariant> = {
    PLANNED: "primary",
    COMPLETED: "success",
    CANCELLED: "error",
    NO_SHOW: "warning",
  };
  return variants[status] || "default";
}
