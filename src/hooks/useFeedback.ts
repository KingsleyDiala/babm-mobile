/**
 * useFeedback Hook
 * Provides easy-to-use feedback modal state management
 * Use this hook to show success, error, warning, or info modals throughout the app
 *
 * @example
 * ```tsx
 * const { showSuccess, showError, FeedbackModalComponent } = useFeedback();
 *
 * // Show success feedback
 * showSuccess({
 *   title: "Payment Successful",
 *   message: "Your payment has been processed",
 * });
 *
 * // Show error feedback
 * showError({
 *   title: "Payment Failed",
 *   message: "Please try again later",
 * });
 *
 * // Render the modal
 * return (
 *   <View>
 *     {/* Your content *\/}
 *     <FeedbackModalComponent />
 *   </View>
 * );
 * ```
 */

import { useState, useCallback, useMemo } from "react";
import React from "react";

import { FeedbackModal, type FeedbackType, type FeedbackModalProps } from "@/components/ui";
import { useTranslation } from "@/i18n";

// =============================================================================
// Types
// =============================================================================

export interface FeedbackOptions {
  /** Main title text */
  title: string;
  /** Description message below title */
  message?: string;
  /** Primary button text (defaults to translated "OK" or "Done") */
  buttonText?: string;
  /** Secondary button text */
  secondaryButtonText?: string;
  /** Secondary button callback */
  onSecondaryPress?: () => void;
  /** Called when the modal is dismissed */
  onDismiss?: () => void;
  /** Whether to close on backdrop press (default: true) */
  closeOnBackdrop?: boolean;
  /** Auto-dismiss delay in ms (0 = disabled) */
  autoDismissDelay?: number;
  /** Whether to trigger haptic feedback (default: true) */
  enableHaptics?: boolean;
}

export interface UseFeedbackReturn {
  /** Show success feedback */
  showSuccess: (options: FeedbackOptions) => void;
  /** Show error feedback */
  showError: (options: FeedbackOptions) => void;
  /** Show warning feedback */
  showWarning: (options: FeedbackOptions) => void;
  /** Show info feedback */
  showInfo: (options: FeedbackOptions) => void;
  /** Generic show function with type parameter */
  show: (type: FeedbackType, options: FeedbackOptions) => void;
  /** Hide the current feedback modal */
  hide: () => void;
  /** Whether the modal is currently visible */
  isVisible: boolean;
  /** The FeedbackModal component to render in your screen */
  FeedbackModalComponent: React.FC;
}

// =============================================================================
// Hook
// =============================================================================

export function useFeedback(): UseFeedbackReturn {
  const { t } = useTranslation();

  // Modal state
  const [visible, setVisible] = useState(false);
  const [type, setType] = useState<FeedbackType>("success");
  const [options, setOptions] = useState<FeedbackOptions>({
    title: "",
    message: "",
  });

  // Store callbacks in refs to avoid stale closures
  const [callbacks, setCallbacks] = useState<{
    onDismiss?: () => void;
    onSecondaryPress?: () => void;
  }>({});

  // Hide modal
  const hide = useCallback(() => {
    setVisible(false);
    // Call onDismiss callback if provided
    callbacks.onDismiss?.();
    // Clear callbacks after dismissal
    setCallbacks({});
  }, [callbacks]);

  // Generic show function
  const show = useCallback((feedbackType: FeedbackType, feedbackOptions: FeedbackOptions) => {
    setType(feedbackType);
    setOptions(feedbackOptions);
    setCallbacks({
      onDismiss: feedbackOptions.onDismiss,
      onSecondaryPress: feedbackOptions.onSecondaryPress,
    });
    setVisible(true);
  }, []);

  // Convenience methods
  const showSuccess = useCallback(
    (feedbackOptions: FeedbackOptions) => show("success", feedbackOptions),
    [show]
  );

  const showError = useCallback(
    (feedbackOptions: FeedbackOptions) => show("error", feedbackOptions),
    [show]
  );

  const showWarning = useCallback(
    (feedbackOptions: FeedbackOptions) => show("warning", feedbackOptions),
    [show]
  );

  const showInfo = useCallback(
    (feedbackOptions: FeedbackOptions) => show("info", feedbackOptions),
    [show]
  );

  // Handle secondary press
  const handleSecondaryPress = useCallback(() => {
    callbacks.onSecondaryPress?.();
    hide();
  }, [callbacks, hide]);

  // Modal props
  const modalProps: FeedbackModalProps = useMemo(
    () => ({
      visible,
      type,
      title: options.title,
      message: options.message,
      buttonText: options.buttonText || t("common.done"),
      onDismiss: hide,
      secondaryButtonText: options.secondaryButtonText,
      onSecondaryPress: options.secondaryButtonText ? handleSecondaryPress : undefined,
      closeOnBackdrop: options.closeOnBackdrop ?? true,
      autoDismissDelay: options.autoDismissDelay ?? 0,
      enableHaptics: options.enableHaptics ?? true,
    }),
    [visible, type, options, hide, handleSecondaryPress, t]
  );

  // Component to render
  const FeedbackModalComponent: React.FC = useCallback(
    () => React.createElement(FeedbackModal, modalProps),
    [modalProps]
  );

  return {
    showSuccess,
    showError,
    showWarning,
    showInfo,
    show,
    hide,
    isVisible: visible,
    FeedbackModalComponent,
  };
}

export default useFeedback;
