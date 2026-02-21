/**
 * useStripeTerminal Hook
 * Manages Stripe Terminal SDK for Tap to Pay (NFC) payments
 * Used by instructors during lesson completion
 *
 * IMPORTANT: This hook must be used within a StripeTerminalProvider
 * NOTE: This hook requires native modules and won't work in Expo Go
 */

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { Platform } from "react-native";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { stripeApi } from "@/api/stripe.api";
import {
  stripeQueryKeys,
  type PaymentIntent,
  type TerminalConfig,
  type StripeConfig,
  type CreateTerminalPaymentIntentRequest,
} from "@/types/stripe";
import { logger } from "@/utils/logger";

// Import centralized Stripe SDK loader
import {
  isExpoGo,
  getStripeTerminalSDK,
  getTerminalDiscoveryMethod,
  type TerminalReaderType as ReaderType,
  type TerminalPaymentIntentType,
  type TerminalSDKHook,
} from "@/lib/stripe-sdk";

/**
 * Terminal error codes for i18n translation
 * Use these with t(`lessonDetail.payment.terminalErrors.${code}`)
 */
export const TERMINAL_ERROR_CODES = {
  EXPO_GO: "notAvailableExpoGo",
  NATIVE_MODULES_FAILED: "nativeModulesFailed",
  NOT_ENABLED: "notEnabled",
  NO_READERS_FOUND: "noReadersFound",
  CONNECTION_FAILED: "connectionFailed",
  READER_NOT_AVAILABLE: "readerNotAvailable",
  OS_VERSION_NOT_SUPPORTED: "osVersionNotSupported",
} as const;

export type TerminalErrorCode = (typeof TERMINAL_ERROR_CODES)[keyof typeof TERMINAL_ERROR_CODES];

/**
 * Track why the SDK isn't available - stores error code for translation
 */
let sdkUnavailableErrorCode: TerminalErrorCode | null = null;
if (isExpoGo) {
  sdkUnavailableErrorCode = TERMINAL_ERROR_CODES.EXPO_GO;
}

/**
 * Extract a readable error message from SDK error objects
 * SDK errors can be Error instances, plain objects with message/code, or other formats
 * Native module errors often have non-enumerable properties that need special handling
 */
function extractErrorMessage(error: unknown): string {
  if (!error) return "Unknown error";

  // Primitive types first
  if (typeof error === "string") {
    return error;
  }

  if (typeof error !== "object") {
    return String(error);
  }

  // Now we know it's an object
  const errorObj = error as Record<string, unknown>;

  // Axios error - extract the API response message before falling through to generic Error handling
  if (error instanceof Error && "response" in errorObj) {
    const response = errorObj.response as Record<string, unknown> | undefined;
    if (response && typeof response === "object") {
      const data = response.data as Record<string, unknown> | undefined;
      if (data && typeof data.message === "string" && data.message) {
        return data.message;
      }
    }
    return error.message || error.name || "Error (no message)";
  }

  // Standard Error instance
  if (error instanceof Error) {
    return error.message || error.name || "Error (no message)";
  }

  // Try common error properties (including Stripe SDK specific ones)
  const messageProps = [
    "message",
    "localizedMessage",
    "userInfo",
    "description",
    "reason",
    "errorMessage",
    "error",
  ];

  for (const prop of messageProps) {
    const value = errorObj[prop];
    if (typeof value === "string" && value) {
      return value;
    }
    // Handle nested error objects (common in native modules)
    if (typeof value === "object" && value !== null) {
      const nested = value as Record<string, unknown>;
      if (typeof nested.message === "string" && nested.message) {
        return nested.message;
      }
    }
  }

  // Try code property
  if (typeof errorObj.code === "string" && errorObj.code) {
    return `Error code: ${errorObj.code}`;
  }
  if (typeof errorObj.code === "number") {
    return `Error code: ${errorObj.code}`;
  }

  // Try to get all property names (including non-enumerable)
  try {
    const allProps = Object.getOwnPropertyNames(errorObj);
    const propsWithValues: Record<string, unknown> = {};

    for (const prop of allProps) {
      try {
        const value = errorObj[prop];
        if (value !== undefined && value !== null && typeof value !== "function") {
          propsWithValues[prop] = value;
        }
      } catch {
        // Skip properties that throw on access
      }
    }

    if (Object.keys(propsWithValues).length > 0) {
      const stringified = JSON.stringify(propsWithValues);
      if (stringified && stringified !== "{}") {
        return stringified;
      }
    }
  } catch {
    // Ignore errors during property enumeration
  }

  // Try standard JSON.stringify as fallback
  try {
    const stringified = JSON.stringify(error);
    if (stringified && stringified !== "{}" && stringified !== "[object Object]") {
      return stringified;
    }
  } catch {
    // Ignore stringify errors
  }

  // Last resort - get constructor name or type info
  const constructorName = errorObj.constructor?.name;
  if (constructorName && constructorName !== "Object") {
    return `${constructorName} error (no details available)`;
  }

  return "Unknown error (could not extract details)";
}

/**
 * Discovery method enum from SDK (loaded via centralized loader)
 * The SDK exports DiscoveryMethod with these values:
 * - BluetoothScan: for Bluetooth card readers
 * - Internet: for internet-connected readers
 * - TapToPay: for Tap to Pay on iPhone (NFC) - renamed from LocalMobile in beta.24
 *
 * NOTE: In SDK version beta.24+, "LocalMobile" was renamed to "TapToPay"
 */
const DiscoveryMethod = getTerminalDiscoveryMethod();

/**
 * Get the loaded Terminal SDK module via centralized loader
 */
const loadedTerminalModule = getStripeTerminalSDK();

// Set error code if SDK loading failed (not in Expo Go case, which is already handled)
if (!isExpoGo && !loadedTerminalModule) {
  sdkUnavailableErrorCode = TERMINAL_ERROR_CODES.NATIVE_MODULES_FAILED;
}

// Log SDK loading status
if (loadedTerminalModule) {
  const enumDetails = DiscoveryMethod
    ? {
        keys: Object.keys(DiscoveryMethod),
        TapToPay: DiscoveryMethod.TapToPay,
        LocalMobile: DiscoveryMethod.LocalMobile,
      }
    : "DiscoveryMethod enum not found - will use string literals";

  logger.info("[useStripeTerminal] SDK module loaded via centralized loader", {
    context: {
      hasModule: !!loadedTerminalModule,
      hasDiscoveryMethod: !!DiscoveryMethod,
      enumDetails,
    },
  });
} else if (!isExpoGo) {
  logger.warn("[useStripeTerminal] SDK module not available");
} else {
  logger.info("[useStripeTerminal] Expo Go detected - SDK not available");
}

// ============================================
// TYPES
// ============================================

// Re-export shared types from types file
export type { TerminalConnectionStatus, PaymentCollectionStatus } from "./useStripeTerminal.types";

import type { TerminalConnectionStatus, PaymentCollectionStatus } from "./useStripeTerminal.types";

interface UseStripeTerminalOptions {
  /** Auto-fetch config on mount */
  autoFetchConfig?: boolean;
  /** Auto-initialize terminal on mount */
  autoInitialize?: boolean;
}

/** Result from terminal initialization */
interface InitializeTerminalResult {
  success: boolean;
  /** Human-readable error message (may be in English) */
  error?: string;
  /** Error code for i18n translation - use with t(`lessonDetail.payment.terminalErrors.${errorCode}`) */
  errorCode?: TerminalErrorCode;
  /** The connected reader (available on success) */
  reader?: ReaderType;
}

interface UseStripeTerminalResult {
  // Configuration
  config: StripeConfig | null;
  terminalConfig: TerminalConfig | null;
  isConfigLoading: boolean;
  configError: Error | null;
  isEnabled: boolean;
  isTestMode: boolean;

  // Connection
  connectionStatus: TerminalConnectionStatus;
  connectionError: string | null;
  isConnected: boolean;
  connectedReader: ReaderType | null;

  // Payment Collection
  paymentStatus: PaymentCollectionStatus;
  currentPaymentIntent: PaymentIntent | null;
  paymentError: string | null;
  lastPaymentAmount: number | null;

  // Actions
  initializeTerminal: () => Promise<InitializeTerminalResult>;
  collectPayment: (params: CollectPaymentParams) => Promise<PaymentCollectionResult>;
  cancelPayment: () => Promise<void>;
  disconnectReader: () => Promise<void>;
  refetchConfig: () => void;
  /** Reset payment status to idle - call when closing payment sheet or before retry */
  resetPaymentStatus: () => void;
}

interface CollectPaymentParams {
  /** Amount in EUR (e.g., 50.00) */
  amount: number;
  /** Student ID */
  studentId?: string;
  /** Benefactor ID */
  benefactorId?: string;
  /** Invoice IDs being paid */
  invoiceIds?: string[];
  /** Appointment ID (for lesson payments) */
  appointmentId?: string;
  /** Payment description */
  description?: string;
}

interface PaymentCollectionResult {
  success: boolean;
  paymentIntentId?: string;
  amountCaptured?: number;
  /** Human-readable error message (may be in English) */
  error?: string;
  /** Error code for i18n translation - use with t(`lessonDetail.payment.terminalErrors.${errorCode}`) */
  errorCode?: TerminalErrorCode;
}

// ============================================
// HOOK IMPLEMENTATION
// ============================================

/**
 * Hook for managing Stripe Terminal / Tap to Pay
 *
 * @example
 * ```tsx
 * const { collectPayment, isConnected, paymentStatus } = useStripeTerminal();
 *
 * const handlePayment = async () => {
 *   const result = await collectPayment({
 *     amount: 45.00,
 *     studentId: 'student-123',
 *     description: 'Driving lesson payment'
 *   });
 *   if (result.success) {
 *     toast.success('Payment successful!');
 *   }
 * };
 * ```
 */
/**
 * Internal hook that wraps the SDK hook call
 * This is always called (hooks rule compliance) but returns null when SDK unavailable
 */
function useTerminalSDKInternal(
  discoveredReadersRef: React.MutableRefObject<ReaderType[]>
): TerminalSDKHook | null {
  // Stable callbacks for SDK hook options
  const onUpdateDiscoveredReaders = useCallback(
    (readers: ReaderType[]) => {
      logger.info("Discovered readers", { context: { count: readers.length } });
      discoveredReadersRef.current = readers;
    },
    [discoveredReadersRef]
  );

  const onDidChangeConnectionStatus = useCallback((status: string) => {
    logger.info("Terminal connection status changed", { context: { status } });
  }, []);

  // Apple TTPOi requirement 1.6: Track T&C acceptance from the Apple SDK
  // This fires when the user accepts the T&C through the native Apple-provided UI
  // (presented by the SDK during connectReader with tosAcceptancePermitted: true)
  const onDidAcceptTermsOfService = useCallback(() => {
    logger.info("[TTPOi] Terms of Service accepted via Apple SDK");
  }, []);

  // Call the SDK hook if available - this is always called in the same order
  // When loadedTerminalModule is null, we skip this hook call entirely at the module level
  if (!loadedTerminalModule) {
    return null;
  }

  return loadedTerminalModule.useStripeTerminal({
    onUpdateDiscoveredReaders,
    onDidChangeConnectionStatus,
    onDidAcceptTermsOfService,
  });
}

export function useStripeTerminal(options: UseStripeTerminalOptions = {}): UseStripeTerminalResult {
  const { autoFetchConfig = true, autoInitialize = false } = options;
  const queryClient = useQueryClient();

  // Refs (declared before other hooks to maintain hook order)
  const discoveredReadersRef = useRef<ReaderType[]>([]);
  const currentPaymentIntentRef = useRef<TerminalPaymentIntentType | null>(null);
  const isInitializingRef = useRef(false); // Prevent concurrent initialization
  const isPaymentInProgressRef = useRef(false); // Prevent concurrent payment attempts
  const tokenRefreshRetryCountRef = useRef(0); // Track retry attempts for expired token in initializeTerminal
  const paymentRetryCountRef = useRef(0); // Track retry attempts for expired token in collectPayment
  const sdkHookRef = useRef<TerminalSDKHook | null>(null); // Latest SDK hook reference for async callbacks
  const connectedReaderRef = useRef<ReaderType | null>(null); // Track connected reader directly (survives async callbacks)

  // Call internal SDK hook wrapper (always called for consistent hook order)
  const sdkHook = useTerminalSDKInternal(discoveredReadersRef);

  // Keep ref updated with latest SDK hook for use in async callbacks
  // This prevents stale closure issues when checking connectedReader during payment
  sdkHookRef.current = sdkHook;

  // Memoize fallback functions to prevent dependency changes
  // These are used when the SDK is not available (Expo Go or native module issues)
  const fallbackFunctions = useMemo(() => {
    // Default fallback message (will be replaced with translated error in consumer)
    const errorMessage = "Tap to Pay requires a development build with native modules.";
    return {
      initialize: async () => ({ error: { message: errorMessage } }),
      discoverReaders: async () => ({ error: { message: errorMessage } }),
      connectReader: async () => ({ error: { message: errorMessage } }),
      disconnectReader: async () => {},
      collectPaymentMethod: async () => ({
        error: { message: errorMessage },
        paymentIntent: undefined,
      }),
      confirmPaymentIntent: async () => ({ error: { message: errorMessage } }),
      cancelCollectPaymentMethod: async () => {},
      retrievePaymentIntent: async () => ({
        error: { message: errorMessage },
        paymentIntent: undefined,
      }),
    };
  }, []);

  // Use SDK functions or stable fallbacks
  const initializeSDK = sdkHook?.initialize ?? fallbackFunctions.initialize;
  const discoverReaders = sdkHook?.discoverReaders ?? fallbackFunctions.discoverReaders;
  const connectReader = sdkHook?.connectReader ?? fallbackFunctions.connectReader;
  const disconnectReaderSDK = sdkHook?.disconnectReader ?? fallbackFunctions.disconnectReader;
  const collectPaymentMethod =
    sdkHook?.collectPaymentMethod ?? fallbackFunctions.collectPaymentMethod;
  const confirmPaymentSDK = sdkHook?.confirmPaymentIntent ?? fallbackFunctions.confirmPaymentIntent;
  const cancelCollectPaymentMethod =
    sdkHook?.cancelCollectPaymentMethod ?? fallbackFunctions.cancelCollectPaymentMethod;
  const connectedReader = sdkHook?.connectedReader ?? null;
  const retrievePaymentIntent =
    sdkHook?.retrievePaymentIntent ?? fallbackFunctions.retrievePaymentIntent;

  // Local state
  const [connectionStatus, setConnectionStatus] =
    useState<TerminalConnectionStatus>("disconnected");
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentCollectionStatus>("idle");
  const [currentPaymentIntent, setCurrentPaymentIntent] = useState<PaymentIntent | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [lastPaymentAmount, setLastPaymentAmount] = useState<number | null>(null);
  const [isSDKInitialized, setIsSDKInitialized] = useState(false);

  // ============================================
  // QUERIES
  // ============================================

  // Fetch Stripe configuration
  const configQuery = useQuery({
    queryKey: stripeQueryKeys.config(),
    queryFn: stripeApi.getStripeConfig,
    enabled: autoFetchConfig,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Fetch Terminal configuration
  const terminalConfigQuery = useQuery({
    queryKey: stripeQueryKeys.terminalConfig(),
    queryFn: stripeApi.getTerminalConfig,
    enabled: autoFetchConfig && !!configQuery.data?.enabled,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Memoized config values
  const config = useMemo(() => configQuery.data || null, [configQuery.data]);
  const terminalConfig = useMemo(
    () => terminalConfigQuery.data || null,
    [terminalConfigQuery.data]
  );
  const isEnabled = useMemo(() => config?.enabled || false, [config]);
  const isTestMode = useMemo(() => config?.testMode ?? true, [config]);

  // ============================================
  // MUTATIONS
  // ============================================

  // Create terminal payment intent
  const createPaymentMutation = useMutation({
    mutationFn: (params: CreateTerminalPaymentIntentRequest) =>
      stripeApi.createTerminalPaymentIntent(params),
    onSuccess: (data) => {
      setCurrentPaymentIntent(data);
    },
    onError: (error: Error) => {
      setPaymentError(error.message);
      setPaymentStatus("failed");
    },
  });

  // Capture payment
  const capturePaymentMutation = useMutation({
    mutationFn: (paymentIntentId: string) => stripeApi.captureTerminalPayment(paymentIntentId),
    onSuccess: (data) => {
      setLastPaymentAmount(data.amountCaptured);
      setPaymentStatus("succeeded");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: (error: Error) => {
      setPaymentError(error.message);
      setPaymentStatus("failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  // Cancel payment
  const cancelPaymentMutation = useMutation({
    mutationFn: (paymentIntentId: string) => stripeApi.cancelTerminalPayment(paymentIntentId),
    onSuccess: () => {
      setPaymentStatus("canceled");
      setCurrentPaymentIntent(null);
    },
  });

  // ============================================
  // ACTIONS
  // ============================================

  /**
   * Initialize the terminal SDK and connect to Tap to Pay reader
   *
   * IMPORTANT: Must be used within StripeTerminalProvider
   *
   * @returns Object with success boolean, optional error message, and errorCode for i18n
   */
  const initializeTerminal = useCallback(async (): Promise<InitializeTerminalResult> => {
    // Guard against concurrent initialization attempts
    if (isInitializingRef.current) {
      logger.info("[initializeTerminal] Already initializing, skipping duplicate call");
      return { success: false, error: "Initialization already in progress" };
    }

    // If already connected, return success immediately
    if (connectedReader) {
      logger.info("[initializeTerminal] Already connected to reader, returning success", {
        context: { readerId: connectedReader.serialNumber },
      });
      setConnectionStatus("connected");
      connectedReaderRef.current = connectedReader; // Track in ref for async callbacks
      tokenRefreshRetryCountRef.current = 0; // Reset retry counter
      return { success: true, reader: connectedReader };
    }

    isInitializingRef.current = true;

    logger.info("[initializeTerminal] Starting terminal initialization...", {
      context: {
        hasLoadedModule: !!loadedTerminalModule,
        sdkUnavailableErrorCode,
        isEnabled,
        isTestMode,
        isSDKInitialized,
        DiscoveryMethodAvailable: !!DiscoveryMethod,
        DiscoveryMethodKeys: DiscoveryMethod ? Object.keys(DiscoveryMethod) : [],
        TapToPayValue: DiscoveryMethod?.TapToPay ?? "not available",
        LocalMobileValue: DiscoveryMethod?.LocalMobile ?? "not available",
      },
    });

    // Check iOS version (Tap to Pay requires iOS 16.0+)
    if (
      Platform.OS === "ios" &&
      typeof Platform.Version === "string" &&
      parseFloat(Platform.Version) < 16
    ) {
      const errorCode = TERMINAL_ERROR_CODES.OS_VERSION_NOT_SUPPORTED;
      const error = "Tap to Pay on iPhone requires iOS 16.0 or later. Please update your device.";
      logger.warn("[initializeTerminal] iOS version not supported", {
        context: { version: Platform.Version },
      });
      setConnectionError(error);
      setConnectionStatus("error");
      isInitializingRef.current = false;
      return { success: false, error, errorCode };
    }

    // Check if SDK is available first
    if (!loadedTerminalModule) {
      const errorCode = sdkUnavailableErrorCode || TERMINAL_ERROR_CODES.NATIVE_MODULES_FAILED;
      const error = "Tap to Pay requires a development build with native modules.";
      logger.warn("[initializeTerminal] SDK not available", { context: { errorCode } });
      setConnectionError(error);
      setConnectionStatus("error");
      isInitializingRef.current = false;
      return { success: false, error, errorCode };
    }

    if (!isEnabled) {
      const errorCode = TERMINAL_ERROR_CODES.NOT_ENABLED;
      const error = "Stripe payments are not enabled";
      logger.warn("[initializeTerminal] Stripe not enabled");
      setConnectionError(error);
      isInitializingRef.current = false;
      return { success: false, error, errorCode };
    }

    setConnectionStatus("connecting");
    setConnectionError(null);

    try {
      // Step 1: Initialize the SDK (token provider comes from StripeTerminalProvider)
      if (!isSDKInitialized) {
        logger.info("[initializeTerminal] Step 1: Calling SDK initialize...");
        const { error: initError } = await initializeSDK();

        if (initError) {
          const errorMessage = extractErrorMessage(initError);
          const errorDetails = {
            message: errorMessage,
            code: (initError as { code?: string }).code,
            rawError: JSON.stringify(initError),
          };
          logger.error("[initializeTerminal] SDK initialize failed", null, {
            context: errorDetails,
          });
          throw new Error(errorMessage || "SDK initialization failed");
        }
        logger.info("[initializeTerminal] SDK initialized successfully");
        setIsSDKInitialized(true);
      } else {
        logger.info("[initializeTerminal] SDK already initialized, skipping");
      }

      // Step 2: Discover Tap to Pay readers (phone's NFC)
      // Note: Already connected check is handled at the top of initializeTerminal
      setConnectionStatus("discovering");

      // IMPORTANT: For Tap to Pay on iPhone, we need to use the correct discovery method
      // NOTE: Tap to Pay only works on physical iPhone XS or later,
      // NOT on iOS Simulator. The simulator has no NFC hardware.
      //
      // SDK version history:
      // - beta.24+: "tapToPay" (renamed from "localMobile")
      // - pre-beta.24: "localMobile"
      // - Some SDK versions use string literals instead of an enum

      // Determine discovery method - try enum first, fallback to string literals
      let discoveryMethod: string;

      if (DiscoveryMethod) {
        // SDK exports DiscoveryMethod enum - use it
        discoveryMethod = DiscoveryMethod.TapToPay || DiscoveryMethod.LocalMobile || "tapToPay";
        logger.info("[initializeTerminal] Using DiscoveryMethod enum", {
          context: { discoveryMethod, source: "enum" },
        });
      } else {
        // SDK doesn't export enum - use string literal
        // Try "tapToPay" first (newer), fallback to "localMobile" (older)
        discoveryMethod = "tapToPay";
        logger.info(
          "[initializeTerminal] DiscoveryMethod enum not available, using string literal",
          {
            context: { discoveryMethod, source: "string" },
          }
        );
      }

      // For Tap to Pay, simulated mode creates a simulated reader for testing
      // On a real device, you can set simulated: false for production
      // On simulator, you MUST use simulated: true (but it won't have real NFC)
      logger.info("[initializeTerminal] Step 2: Discovering readers...", {
        context: {
          discoveryMethod,
          discoveryMethodType: typeof discoveryMethod,
          simulated: isTestMode,
          hasDiscoveryMethodEnum: !!DiscoveryMethod,
        },
      });

      const { error: discoverError } = await discoverReaders({
        discoveryMethod,
        simulated: isTestMode,
      });

      if (discoverError) {
        // Extract full error details - SDK errors may have code, message, and other properties
        const errorMessage = extractErrorMessage(discoverError);
        const errorCode = (discoverError as { code?: string }).code;
        const errorDetails = {
          message: errorMessage,
          code: errorCode,
          rawError: JSON.stringify(discoverError),
        };

        // Handle "AlreadyConnectedToReader" - SDK thinks it's connected but may be stale
        // Force a clean reconnection to ensure we have a valid, working connection
        if (errorCode === "AlreadyConnectedToReader") {
          logger.info(
            "[initializeTerminal] AlreadyConnectedToReader - forcing clean reconnection",
            {
              context: errorDetails,
            }
          );

          // Disconnect to clean up stale state
          try {
            await disconnectReaderSDK();
            connectedReaderRef.current = null; // Clear our tracking ref
            logger.info("[initializeTerminal] Disconnected stale connection");
          } catch (disconnectErr) {
            logger.warn("[initializeTerminal] Disconnect during cleanup failed (continuing)", {
              context: { error: extractErrorMessage(disconnectErr) },
            });
          }

          // Reset state
          setConnectionStatus("disconnected");

          // Wait briefly for SDK to process disconnect
          await new Promise((resolve) => setTimeout(resolve, 200));

          // Retry discovery now that we're cleanly disconnected
          logger.info("[initializeTerminal] Retrying discovery after cleanup...");
          const { error: retryDiscoverError } = await discoverReaders({
            discoveryMethod,
            simulated: false,
          });

          if (retryDiscoverError) {
            const retryErrorMsg = extractErrorMessage(retryDiscoverError);
            logger.error("[initializeTerminal] Retry discovery failed", null, {
              context: { error: retryErrorMsg },
            });
            throw new Error(retryErrorMsg || "Reader discovery failed after cleanup");
          }

          // Continue with normal connection flow below (Step 3)
          logger.info("[initializeTerminal] Retry discovery succeeded, continuing to connect...");
        } else {
          // Only throw for non-recoverable discovery errors
          logger.error("[initializeTerminal] Reader discovery failed", null, {
            context: errorDetails,
          });
          throw new Error(errorMessage || "Reader discovery failed");
        }
      }

      // Step 3: Connect to the first available reader
      const readers = discoveredReadersRef.current;
      logger.info("[initializeTerminal] Step 3: Found readers", {
        context: { count: readers.length },
      });

      if (readers.length === 0) {
        const errorCode = TERMINAL_ERROR_CODES.NO_READERS_FOUND;
        const error = "No Tap to Pay readers found. Ensure NFC is enabled.";
        logger.warn("[initializeTerminal] No readers found");
        setConnectionError(error);
        setConnectionStatus("error");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        isInitializingRef.current = false;
        return { success: false, error, errorCode };
      }

      const reader = readers[0];
      if (!reader) {
        const errorCode = TERMINAL_ERROR_CODES.READER_NOT_AVAILABLE;
        const error = "Reader not available";
        logger.warn("[initializeTerminal] Reader not available");
        setConnectionError(error);
        setConnectionStatus("error");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        isInitializingRef.current = false;
        return { success: false, error, errorCode };
      }

      logger.info("[initializeTerminal] Step 4: Connecting to reader...", {
        context: {
          readerId: reader.serialNumber,
          discoveryMethod,
          discoveryMethodType: typeof discoveryMethod,
          locationId: terminalConfig?.locationId || "none",
        },
      });

      const locationId = terminalConfig?.locationId;

      // Connect using the same discovery method enum value
      // For LocalMobile, locationId is optional but recommended for accounting purposes
      // Apple TTPOi requirement 1.6: tosAcceptancePermitted enables the SDK to present
      // Apple T&C natively when connecting — this is the authoritative T&C acceptance,
      // not a local flag. The SDK handles persistence of acceptance state.
      const { error: connectError } = await connectReader(
        {
          reader,
          locationId: locationId || undefined,
          tosAcceptancePermitted: true,
        },
        discoveryMethod
      );

      if (connectError) {
        const errorMessage = extractErrorMessage(connectError);
        const connectErrorCode = (connectError as { code?: string }).code;
        const errorDetails = {
          message: errorMessage,
          code: connectErrorCode,
          rawError: JSON.stringify(connectError),
        };

        // Handle "AlreadyConnectedToReader" as success during connection attempt
        if (connectErrorCode === "AlreadyConnectedToReader") {
          logger.info("[initializeTerminal] Already connected (caught during connect)", {
            context: errorDetails,
          });
          setConnectionStatus("connected");
          connectedReaderRef.current = reader; // Track in ref for async callbacks
          isInitializingRef.current = false;
          tokenRefreshRetryCountRef.current = 0; // Reset retry counter
          return { success: true, reader };
        }

        logger.error("[initializeTerminal] Reader connection failed", null, {
          context: errorDetails,
        });
        throw new Error(errorMessage || "Reader connection failed");
      }

      setConnectionStatus("connected");
      connectedReaderRef.current = reader; // Track in ref for async callbacks
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      logger.info("[initializeTerminal] Terminal connected successfully", {
        context: { readerId: reader.serialNumber },
      });
      isInitializingRef.current = false;
      tokenRefreshRetryCountRef.current = 0; // Reset retry counter on success
      return { success: true, reader };
    } catch (error) {
      isInitializingRef.current = false;
      const message = extractErrorMessage(error);

      // Log detailed diagnostic info about the error object
      const errorDiagnostics: Record<string, unknown> = {
        extractedMessage: message,
        errorType: typeof error,
        isError: error instanceof Error,
        constructorName: error?.constructor?.name,
      };

      // Try to get all properties for debugging
      if (typeof error === "object" && error !== null) {
        try {
          errorDiagnostics.ownPropertyNames = Object.getOwnPropertyNames(error);
          errorDiagnostics.keys = Object.keys(error as object);
          // Try accessing common properties directly
          const errorObj = error as Record<string, unknown>;
          if (errorObj.message !== undefined) errorDiagnostics.message = errorObj.message;
          if (errorObj.code !== undefined) errorDiagnostics.code = errorObj.code;
          if (errorObj.error !== undefined) errorDiagnostics.nestedError = String(errorObj.error);
          if (errorObj.userInfo !== undefined) errorDiagnostics.userInfo = errorObj.userInfo;
        } catch {
          errorDiagnostics.diagnosticError = "Could not enumerate properties";
        }
      }

      // Check for expired token error - attempt automatic refresh and retry
      const isExpiredTokenError =
        message.toLowerCase().includes("expired") &&
        (message.toLowerCase().includes("api key") || message.toLowerCase().includes("token"));

      if (isExpiredTokenError && tokenRefreshRetryCountRef.current < 1) {
        logger.info("[initializeTerminal] Detected expired token, attempting refresh and retry", {
          context: { retryCount: tokenRefreshRetryCountRef.current, message },
        });

        tokenRefreshRetryCountRef.current += 1;

        // Reset SDK state to force fresh token fetch
        try {
          await disconnectReaderSDK();
          connectedReaderRef.current = null; // Clear our tracking ref
          logger.info("[initializeTerminal] Disconnected reader for token refresh");
        } catch (disconnectError) {
          logger.warn("[initializeTerminal] Disconnect during token refresh failed (continuing)", {
            context: { error: extractErrorMessage(disconnectError) },
          });
        }

        // Reset SDK initialization state
        setIsSDKInitialized(false);
        isInitializingRef.current = false;

        // Retry initialization (this will fetch a fresh token from the provider)
        logger.info("[initializeTerminal] Retrying initialization with fresh token...");
        return initializeTerminal();
      }

      // Reset retry counter on non-token errors or after max retries
      tokenRefreshRetryCountRef.current = 0;

      logger.error("[initializeTerminal] Initialization failed", null, {
        context: errorDiagnostics,
      });
      setConnectionError(message);
      setConnectionStatus("error");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Return CONNECTION_FAILED for generic errors during initialization
      return { success: false, error: message, errorCode: TERMINAL_ERROR_CODES.CONNECTION_FAILED };
    }
  }, [
    isEnabled,
    isTestMode,
    isSDKInitialized,
    initializeSDK,
    discoverReaders,
    connectReader,
    disconnectReaderSDK,
    connectedReader,
    terminalConfig?.locationId,
  ]);

  /**
   * Collect a payment using Tap to Pay
   *
   * @param params - Payment parameters
   * @returns Payment result
   */
  const collectPayment = useCallback(
    async (params: CollectPaymentParams): Promise<PaymentCollectionResult> => {
      // Guard against concurrent payment attempts
      if (isPaymentInProgressRef.current) {
        logger.info("[collectPayment] Payment already in progress, skipping duplicate call");
        return { success: false, error: "Payment already in progress" };
      }

      // Validation
      if (!isEnabled) {
        return {
          success: false,
          error: "Stripe payments are not enabled",
          errorCode: TERMINAL_ERROR_CODES.NOT_ENABLED,
        };
      }

      if (params.amount <= 0) {
        return { success: false, error: "Amount must be positive" };
      }

      // Mark payment as in progress IMMEDIATELY for instant feedback
      isPaymentInProgressRef.current = true;
      setPaymentStatus("creating");
      setPaymentError(null);
      setLastPaymentAmount(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Yield to event loop to ensure UI updates with loading state before initialization
      // This prevents the "no spinner" issue when terminal initialization takes time
      await new Promise((resolve) => setTimeout(resolve, 0));

      if (connectionStatus !== "connected" || !connectedReader) {
        // Try to initialize first (button already shows loading state)
        const initResult = await initializeTerminal();
        if (!initResult.success) {
          // Reset state on initialization failure
          isPaymentInProgressRef.current = false;
          setPaymentStatus("failed");
          // Return the actual error from initializeTerminal with error code for i18n
          return {
            success: false,
            error: initResult.error || "Terminal connection failed. Please try again.",
            errorCode: initResult.errorCode || TERMINAL_ERROR_CODES.CONNECTION_FAILED,
          };
        }

        // Verify we have a reader from the initialization result
        if (!initResult.reader) {
          logger.error("[collectPayment] No reader returned from initialization");
          isPaymentInProgressRef.current = false;
          setPaymentStatus("failed");
          return {
            success: false,
            error: "Reader connection failed. Please try again.",
            errorCode: TERMINAL_ERROR_CODES.CONNECTION_FAILED,
          };
        }

        logger.info("[collectPayment] Reader connected after initialization", {
          context: { readerId: initResult.reader.serialNumber },
        });

        // CRITICAL: We now track connected reader directly in connectedReaderRef
        // This was set in initializeTerminal when connection succeeded
        // This avoids issues with React state updates not being visible in async callbacks

        // Verify our ref was set by initializeTerminal
        if (!connectedReaderRef.current) {
          logger.error("[collectPayment] connectedReaderRef not set after initialization", {
            context: {
              ourConnectionStatus: connectionStatus,
              hasInitReader: !!initResult.reader,
            },
          });
          isPaymentInProgressRef.current = false;
          setPaymentStatus("failed");
          return {
            success: false,
            error: "Reader connection not ready. Please try again.",
            errorCode: TERMINAL_ERROR_CODES.CONNECTION_FAILED,
          };
        }

        logger.info("[collectPayment] Reader confirmed connected via ref", {
          context: {
            readerId: connectedReaderRef.current.serialNumber,
          },
        });
      }

      try {
        // Step 1: Create payment intent on backend
        logger.info("Creating payment intent", { context: { amount: params.amount } });

        const paymentIntent = await createPaymentMutation.mutateAsync({
          amount: params.amount,
          studentId: params.studentId,
          benefactorId: params.benefactorId,
          invoiceIds: params.invoiceIds,
          appointmentId: params.appointmentId,
          description: params.description,
        });

        // Step 2: Retrieve the payment intent from SDK using client secret
        const { paymentIntent: sdkPaymentIntent, error: retrieveError } =
          await retrievePaymentIntent(paymentIntent.clientSecret);

        if (retrieveError || !sdkPaymentIntent) {
          const errorMsg = retrieveError
            ? extractErrorMessage(retrieveError)
            : "Failed to retrieve payment intent";
          throw new Error(errorMsg);
        }

        // Store SDK payment intent reference
        currentPaymentIntentRef.current = sdkPaymentIntent;

        // Step 3: Collect payment method (NFC tap)
        setPaymentStatus("collecting");
        logger.info("Waiting for NFC tap");

        // Final safety check - verify we have a reader tracked before collecting payment
        // Use connectedReaderRef which is set directly when connection succeeds
        if (!connectedReaderRef.current) {
          // The ref was cleared mid-payment (likely by a concurrent auto-init or connection sync).
          // Check if the SDK still reports a connected reader and recover if possible.
          const latestSdkReader = sdkHookRef.current?.connectedReader;
          if (latestSdkReader) {
            logger.warn(
              "[collectPayment] connectedReaderRef was null but SDK still has reader - recovering",
              { context: { readerId: latestSdkReader.serialNumber } }
            );
            connectedReaderRef.current = latestSdkReader;
          } else {
            logger.error("[collectPayment] connectedReaderRef became null and SDK has no reader");
            throw new Error("No reader is connected. Please try again.");
          }
        }

        const { paymentIntent: collectedPI, error: collectError } = await collectPaymentMethod({
          paymentIntent: sdkPaymentIntent,
        });

        if (collectError) {
          const errorMsg = extractErrorMessage(collectError);
          throw new Error(errorMsg);
        }

        if (!collectedPI) {
          throw new Error("No payment intent returned from SDK");
        }

        // Step 4: Confirm/process the payment
        setPaymentStatus("processing");
        logger.info("Processing payment");

        const { error: confirmError } = await confirmPaymentSDK({
          paymentIntent: collectedPI,
        });

        if (confirmError) {
          const errorMsg = extractErrorMessage(confirmError);
          throw new Error(errorMsg);
        }

        // Step 5: Capture on backend
        setPaymentStatus("capturing");
        logger.info("Capturing payment on backend");

        const result = await capturePaymentMutation.mutateAsync(
          paymentIntent.stripePaymentIntentId
        );

        // Clear refs
        currentPaymentIntentRef.current = null;

        // Invalidate related queries
        queryClient.invalidateQueries({ queryKey: ["invoices"] });

        logger.info("Payment completed successfully", {
          context: { amountCaptured: result.amountCaptured },
        });

        isPaymentInProgressRef.current = false;
        return {
          success: true,
          paymentIntentId: paymentIntent.stripePaymentIntentId,
          amountCaptured: result.amountCaptured,
        };
      } catch (error) {
        // Extract detailed error information using helper
        const message = extractErrorMessage(error);

        // Check if this is an expired token error - attempt automatic refresh and retry
        // BUT only if we haven't reached the capture stage yet, since capture may have succeeded
        const isExpiredTokenError =
          message.toLowerCase().includes("expired") &&
          (message.toLowerCase().includes("api key") || message.toLowerCase().includes("token"));

        // Don't retry if we've reached or passed the capture stage - payment may have succeeded
        // paymentStatus will be "capturing" if we got to step 5 before the error
        const hasReachedCaptureStage = paymentStatus === "capturing";

        if (isExpiredTokenError && paymentRetryCountRef.current < 1 && !hasReachedCaptureStage) {
          logger.info(
            "[collectPayment] Detected expired token, resetting connection and retrying",
            {
              context: { retryCount: paymentRetryCountRef.current, message, paymentStatus },
            }
          );

          paymentRetryCountRef.current += 1;

          // Reset SDK and connection state to force fresh token
          try {
            await disconnectReaderSDK();
            connectedReaderRef.current = null; // Clear our tracking ref
            logger.info("[collectPayment] Disconnected reader for token refresh");
          } catch (disconnectError) {
            logger.warn("[collectPayment] Disconnect during token refresh failed (continuing)", {
              context: { error: extractErrorMessage(disconnectError) },
            });
          }

          setIsSDKInitialized(false);
          setConnectionStatus("disconnected");
          isPaymentInProgressRef.current = false;

          // Retry the payment (this will re-initialize with fresh token)
          logger.info("[collectPayment] Retrying payment with fresh connection...");
          return collectPayment(params);
        }

        // Reset retry counter after handling (or if max retries reached)
        paymentRetryCountRef.current = 0;
        isPaymentInProgressRef.current = false;

        // Check if this is a user-initiated cancellation (not a real error)
        const isCancellation =
          message.toLowerCase().includes("canceled") ||
          message.toLowerCase().includes("cancelled") ||
          message.toLowerCase().includes("user aborted");

        if (isCancellation) {
          // Cancellation is not an error - log at info level, no haptic
          logger.info("Payment canceled by user", { context: { message } });
          setPaymentError(null);
          setPaymentStatus("canceled");

          // Reset SDK state after cancellation so next attempt gets fresh token
          // This prevents "Expired API Key" errors when retrying after waiting
          setIsSDKInitialized(false);
          logger.info("Reset SDK state after cancellation for fresh token on retry");
        } else {
          // Real error - log at error level with haptic feedback
          logger.error("Payment failed", null, {
            context: {
              message,
              errorType: typeof error,
              rawError: JSON.stringify(error),
            },
          });
          setPaymentError(message);
          setPaymentStatus("failed");
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

          // Reset SDK state after error so next attempt gets fresh token
          setIsSDKInitialized(false);
          logger.info("Reset SDK state after error for fresh token on retry");
        }

        // Clear refs on error/cancel
        currentPaymentIntentRef.current = null;

        return { success: false, error: isCancellation ? undefined : message };
      }
    },
    // Note: collectPayment calls itself recursively for token refresh retry

    [
      isEnabled,
      connectionStatus,
      connectedReader,
      initializeTerminal,
      createPaymentMutation,
      retrievePaymentIntent,
      collectPaymentMethod,
      confirmPaymentSDK,
      capturePaymentMutation,
      queryClient,
      disconnectReaderSDK,
      paymentStatus,
    ]
  );

  /**
   * Cancel the current payment collection
   */
  const cancelPayment = useCallback(async () => {
    // Cancel SDK payment collection if in progress
    if (paymentStatus === "collecting") {
      try {
        await cancelCollectPaymentMethod();
      } catch (error) {
        logger.error("Failed to cancel SDK payment collection", error, {
          context: { errorMessage: extractErrorMessage(error) },
        });
      }
    }

    // Cancel on backend if we have a payment intent
    if (currentPaymentIntent) {
      try {
        await cancelPaymentMutation.mutateAsync(currentPaymentIntent.stripePaymentIntentId);
      } catch (error) {
        logger.error("Failed to cancel payment on backend", error, {
          context: { errorMessage: extractErrorMessage(error) },
        });
      }
    }

    setPaymentStatus("canceled");
    setCurrentPaymentIntent(null);
    setPaymentError(null);
    currentPaymentIntentRef.current = null;
  }, [currentPaymentIntent, paymentStatus, cancelPaymentMutation, cancelCollectPaymentMethod]);

  /**
   * Disconnect from the reader
   */
  const disconnectReader = useCallback(async () => {
    try {
      await disconnectReaderSDK();
      setConnectionStatus("disconnected");
      connectedReaderRef.current = null; // Clear our tracking ref
      logger.info("Reader disconnected");
    } catch (error) {
      logger.error("Failed to disconnect reader", error, {
        context: { errorMessage: extractErrorMessage(error) },
      });
    }
  }, [disconnectReaderSDK]);

  /**
   * Refetch configuration
   */
  const refetchConfig = useCallback(() => {
    configQuery.refetch();
    terminalConfigQuery.refetch();
  }, [configQuery, terminalConfigQuery]);

  /**
   * Reset payment status to idle
   * Call this when closing the payment sheet or before retrying a payment
   * This clears any previous canceled/failed state so the UI shows fresh
   */
  const resetPaymentStatus = useCallback(() => {
    setPaymentStatus("idle");
    setPaymentError(null);
    setLastPaymentAmount(null);
    setCurrentPaymentIntent(null);
    currentPaymentIntentRef.current = null;
    isPaymentInProgressRef.current = false;
    logger.info("Payment status reset to idle");
  }, []);

  // ============================================
  // EFFECTS
  // ============================================

  // Auto-initialize terminal if requested
  // IMPORTANT: Skip auto-init while a payment is in progress to prevent race conditions.
  // The "AlreadyConnectedToReader" cleanup path in initializeTerminal clears connectedReaderRef,
  // which causes the in-flight payment to fail with "No reader is connected".
  useEffect(() => {
    if (
      autoInitialize &&
      isEnabled &&
      connectionStatus === "disconnected" &&
      !isPaymentInProgressRef.current
    ) {
      initializeTerminal();
    }
  }, [autoInitialize, isEnabled, connectionStatus, initializeTerminal]);

  // Update connection status based on SDK's connectedReader
  // Skip syncing to "disconnected" while a payment is in progress to prevent
  // the auto-init effect from triggering and clearing the reader ref mid-payment.
  useEffect(() => {
    if (connectedReader && connectionStatus !== "connected") {
      setConnectionStatus("connected");
    } else if (
      !connectedReader &&
      connectionStatus === "connected" &&
      !isPaymentInProgressRef.current
    ) {
      setConnectionStatus("disconnected");
    }
  }, [connectedReader, connectionStatus]);

  // ============================================
  // RETURN
  // ============================================

  return {
    // Configuration
    config,
    terminalConfig,
    isConfigLoading: configQuery.isLoading || terminalConfigQuery.isLoading,
    configError: configQuery.error || terminalConfigQuery.error,
    isEnabled,
    isTestMode,

    // Connection
    connectionStatus,
    connectionError,
    isConnected: connectionStatus === "connected" && !!connectedReader,
    connectedReader: connectedReader ?? null,

    // Payment Collection
    paymentStatus,
    currentPaymentIntent,
    paymentError,
    lastPaymentAmount,

    // Actions
    initializeTerminal,
    collectPayment,
    cancelPayment,
    disconnectReader,
    refetchConfig,
    resetPaymentStatus,
  };
}

// ============================================
// HELPER HOOKS (Re-export from useStripeConfig)
// ============================================

// Re-export non-native hooks from useStripeConfig for backwards compatibility
// These hooks don't require native modules and are safe in Expo Go
export { useStripeEnabled, usePaymentAmountDisplay } from "./useStripeConfig";

export default useStripeTerminal;
