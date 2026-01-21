/**
 * useConfirmation Hook
 * Provides easy-to-use confirmation modal state management
 * Use this hook to show confirmation dialogs for destructive or important actions
 *
 * @example
 * ```tsx
 * const { confirm, ConfirmationModalComponent } = useConfirmation();
 *
 * // Show confirmation and handle response
 * const handleDelete = async () => {
 *   const confirmed = await confirm({
 *     type: "danger",
 *     title: "Delete Card",
 *     message: "Are you sure you want to delete this card?",
 *     confirmText: "Delete",
 *   });
 *
 *   if (confirmed) {
 *     // Perform delete action
 *     await deleteCard();
 *   }
 * };
 *
 * // Render the modal
 * return (
 *   <View>
 *     {/* Your content *\/}
 *     <ConfirmationModalComponent />
 *   </View>
 * );
 * ```
 */

import { useState, useCallback, useMemo, useRef } from "react";
import React from "react";

import {
  ConfirmationModal,
  type ConfirmationType,
  type ConfirmationModalProps,
} from "@/components/ui/ConfirmationModal";
import { useTranslation } from "@/i18n";

// =============================================================================
// Types
// =============================================================================

export interface ConfirmationOptions {
  /** Type of confirmation - danger, warning, or info */
  type?: ConfirmationType;
  /** Main title text */
  title: string;
  /** Description message below title */
  message?: string;
  /** Confirm button text (defaults to translated "Confirm") */
  confirmText?: string;
  /** Cancel button text (defaults to translated "Cancel") */
  cancelText?: string;
  /** Whether to close on backdrop press (default: true) */
  closeOnBackdrop?: boolean;
  /** Whether to trigger haptic feedback (default: true) */
  enableHaptics?: boolean;
}

export interface UseConfirmationReturn {
  /** Show confirmation dialog and return promise that resolves to true if confirmed, false if cancelled */
  confirm: (options: ConfirmationOptions) => Promise<boolean>;
  /** Whether the modal is currently visible */
  isVisible: boolean;
  /** The ConfirmationModal component to render in your screen */
  ConfirmationModalComponent: React.FC;
}

// =============================================================================
// Hook
// =============================================================================

export function useConfirmation(): UseConfirmationReturn {
  const { t } = useTranslation();

  // Modal state
  const [visible, setVisible] = useState(false);
  const [options, setOptions] = useState<ConfirmationOptions>({
    title: "",
    message: "",
  });

  // Store resolve function to call when user responds
  const resolveRef = useRef<((value: boolean) => void) | null>(null);

  // Handle confirm
  const handleConfirm = useCallback(() => {
    setVisible(false);
    resolveRef.current?.(true);
    resolveRef.current = null;
  }, []);

  // Handle cancel
  const handleCancel = useCallback(() => {
    setVisible(false);
    resolveRef.current?.(false);
    resolveRef.current = null;
  }, []);

  // Show confirmation and return promise
  const confirm = useCallback((confirmOptions: ConfirmationOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setOptions(confirmOptions);
      setVisible(true);
    });
  }, []);

  // Modal props
  const modalProps: ConfirmationModalProps = useMemo(
    () => ({
      visible,
      type: options.type || "danger",
      title: options.title,
      message: options.message,
      confirmText: options.confirmText || t("common.confirm"),
      cancelText: options.cancelText || t("common.cancel"),
      onConfirm: handleConfirm,
      onCancel: handleCancel,
      closeOnBackdrop: options.closeOnBackdrop ?? true,
      enableHaptics: options.enableHaptics ?? true,
    }),
    [visible, options, handleConfirm, handleCancel, t]
  );

  // Component to render
  const ConfirmationModalComponent: React.FC = useCallback(
    () => React.createElement(ConfirmationModal, modalProps),
    [modalProps]
  );

  return {
    confirm,
    isVisible: visible,
    ConfirmationModalComponent,
  };
}

export default useConfirmation;
