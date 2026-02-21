/**
 * ShakeReportProvider Component
 * Provides shake-to-report functionality across the app
 * Wrap your app/layout with this provider to enable shake detection
 */

import { createContext, useContext, useState, useCallback, useMemo, ReactNode } from "react";

import { useShakeDetector } from "@/hooks/useShakeDetector";
import { ShakeReportSheet } from "./ShakeReportSheet";

// ============================================
// CONTEXT
// ============================================

interface ShakeReportContextValue {
  /** Whether shake detection is enabled */
  isEnabled: boolean;
  /** Enable/disable shake detection */
  setEnabled: (enabled: boolean) => void;
  /** Manually show the report sheet */
  showReportSheet: () => void;
  /** Hide the report sheet */
  hideReportSheet: () => void;
  /** Whether the report sheet is visible */
  isSheetVisible: boolean;
}

const ShakeReportContext = createContext<ShakeReportContextValue | null>(null);

// ============================================
// PROVIDER
// ============================================

export interface ShakeReportProviderProps {
  children: ReactNode;
  /** Whether shake detection is enabled by default (default: true) */
  defaultEnabled?: boolean;
  /** Custom shake detection threshold (default: 1.8) */
  shakeThreshold?: number;
  /** Cooldown period in ms between shakes (default: 2000) */
  shakeCooldown?: number;
}

export function ShakeReportProvider({
  children,
  defaultEnabled = true,
  shakeThreshold = 1.8,
  shakeCooldown = 2000,
}: ShakeReportProviderProps) {
  // State
  const [isEnabled, setIsEnabled] = useState(defaultEnabled);
  const [isSheetVisible, setIsSheetVisible] = useState(false);

  // Handlers
  const showReportSheet = useCallback(() => {
    setIsSheetVisible(true);
  }, []);

  const hideReportSheet = useCallback(() => {
    setIsSheetVisible(false);
  }, []);

  // Set up shake detection
  useShakeDetector({
    enabled: isEnabled,
    threshold: shakeThreshold,
    cooldown: shakeCooldown,
    onShake: showReportSheet,
  });

  // Context value
  const contextValue = useMemo<ShakeReportContextValue>(
    () => ({
      isEnabled,
      setEnabled: setIsEnabled,
      showReportSheet,
      hideReportSheet,
      isSheetVisible,
    }),
    [isEnabled, showReportSheet, hideReportSheet, isSheetVisible]
  );

  return (
    <ShakeReportContext.Provider value={contextValue}>
      {children}
      <ShakeReportSheet visible={isSheetVisible} onClose={hideReportSheet} />
    </ShakeReportContext.Provider>
  );
}

// ============================================
// HOOK
// ============================================

/**
 * Hook to access shake report functionality
 *
 * @example
 * ```tsx
 * const { showReportSheet, setEnabled } = useShakeReport();
 *
 * // Manually trigger report sheet
 * showReportSheet();
 *
 * // Disable shake detection temporarily
 * setEnabled(false);
 * ```
 */
export function useShakeReport(): ShakeReportContextValue {
  const context = useContext(ShakeReportContext);
  if (!context) {
    throw new Error("useShakeReport must be used within a ShakeReportProvider");
  }
  return context;
}

export default ShakeReportProvider;
