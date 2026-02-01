/**
 * Responsive Utilities
 * Utilities for handling responsive layouts across different device sizes
 * Prioritizes tablet (768px+) for document signing workflows
 */

import { useWindowDimensions } from "react-native";

// Breakpoints (in pixels)
export const BREAKPOINTS = {
  PHONE: 0,
  TABLET: 768,
  LARGE_TABLET: 1024,
} as const;

// Device type detection
export interface DeviceType {
  isPhone: boolean;
  isTablet: boolean;
  isLargeTablet: boolean;
  width: number;
  height: number;
}

/**
 * Hook to detect device type based on screen width
 * @returns Device type information
 */
export function useDeviceType(): DeviceType {
  const { width, height } = useWindowDimensions();

  return {
    isPhone: width < BREAKPOINTS.TABLET,
    isTablet: width >= BREAKPOINTS.TABLET && width < BREAKPOINTS.LARGE_TABLET,
    isLargeTablet: width >= BREAKPOINTS.LARGE_TABLET,
    width,
    height,
  };
}

/**
 * Hook to get responsive values based on device type
 * @param options - Values for different device types
 * @returns The appropriate value for the current device
 */
export function useResponsiveValue<T>(options: { phone: T; tablet: T; largeTablet?: T }): T {
  const { isLargeTablet, isTablet } = useDeviceType();

  if (isLargeTablet && options.largeTablet !== undefined) {
    return options.largeTablet;
  }
  if (isTablet) {
    return options.tablet;
  }
  return options.phone;
}

/**
 * Get responsive padding based on device type
 * @param phone - Padding for phone
 * @param tablet - Padding for tablet
 * @param largeTablet - Optional padding for large tablet
 * @returns Responsive padding value
 */
export function useResponsivePadding(phone: number, tablet: number, largeTablet?: number): number {
  return useResponsiveValue({ phone, tablet, largeTablet });
}

/**
 * Get responsive font size based on device type
 * @param phone - Font size for phone
 * @param tablet - Font size for tablet
 * @param largeTablet - Optional font size for large tablet
 * @returns Responsive font size
 */
export function useResponsiveFontSize(phone: number, tablet: number, largeTablet?: number): number {
  return useResponsiveValue({ phone, tablet, largeTablet });
}

/**
 * Get responsive icon size based on device type
 * @param phone - Icon size for phone
 * @param tablet - Icon size for tablet
 * @param largeTablet - Optional icon size for large tablet
 * @returns Responsive icon size
 */
export function useResponsiveIconSize(phone: number, tablet: number, largeTablet?: number): number {
  return useResponsiveValue({ phone, tablet, largeTablet });
}

/**
 * Get responsive spacing based on device type
 * @param phone - Spacing for phone
 * @param tablet - Spacing for tablet
 * @param largeTablet - Optional spacing for large tablet
 * @returns Responsive spacing value
 */
export function useResponsiveSpacing(phone: number, tablet: number, largeTablet?: number): number {
  return useResponsiveValue({ phone, tablet, largeTablet });
}

/**
 * Check if device is in landscape mode
 * @returns True if landscape, false if portrait
 */
export function useIsLandscape(): boolean {
  const { width, height } = useWindowDimensions();
  return width > height;
}
