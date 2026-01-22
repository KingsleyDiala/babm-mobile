/**
 * useStripeTerminal Hook
 * Manages Stripe Terminal SDK for Tap to Pay (NFC) payments
 * Used by instructors during lesson completion
 *
 * IMPORTANT: This hook must be used within a StripeTerminalProvider
 * NOTE: This hook requires native modules and won't work in Expo Go
 */

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import Constants from "expo-constants";

import { stripeApi } from "@/api/stripe.api";
import {
  stripeQueryKeys,
  type PaymentIntent,
  type TerminalConfig,
  type StripeConfig,
  type CreateTerminalPaymentIntentRequest,
} from "@/types/stripe";
import { logger } from "@/utils/logger";

/**
 * Check if we're running in Expo Go (no native module support)
 */
const isExpoGo = Constants.appOwnership === "expo";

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
 * Types for Stripe Terminal SDK (to avoid static imports)
 */
type ReaderType = {
  serialNumber?: string;
  // Add other properties as needed
};

type TerminalPaymentIntentType = {
  id: string;
  // Add other properties as needed
};

type TerminalSDKHookOptions = {
  onUpdateDiscoveredReaders?: (readers: ReaderType[]) => void;
  onDidChangeConnectionStatus?: (status: string) => void;
};

type TerminalSDKHook = {
  initialize: () => Promise<{ error?: { message: string } }>;
  discoverReaders: (params: {
    discoveryMethod: string;
    simulated?: boolean;
  }) => Promise<{ error?: { message: string } }>;
  connectReader: (
    params: { reader: ReaderType; locationId?: string },
    method: string
  ) => Promise<{ error?: { message: string } }>;
  disconnectReader: () => Promise<void>;
  collectPaymentMethod: (params: {
    paymentIntent: TerminalPaymentIntentType;
  }) => Promise<{ paymentIntent?: TerminalPaymentIntentType; error?: { message: string } }>;
  confirmPaymentIntent: (params: {
    paymentIntent: TerminalPaymentIntentType;
  }) => Promise<{ error?: { message: string } }>;
  cancelCollectPaymentMethod: () => Promise<void>;
  connectedReader: ReaderType | null;
  retrievePaymentIntent: (
    clientSecret: string
  ) => Promise<{ paymentIntent?: TerminalPaymentIntentType; error?: { message: string } }>;
};

/**
 * Conditional SDK loading - load module at module level (not inside component)
 */
let loadedTerminalModule: {
  useStripeTerminal: (options: TerminalSDKHookOptions) => TerminalSDKHook;
} | null = null;

if (!isExpoGo) {
  try {
    logger.info("[useStripeTerminal] Loading Stripe Terminal SDK module...");
    loadedTerminalModule = require("@stripe/stripe-terminal-react-native");
    logger.info("[useStripeTerminal] SDK module loaded", {
      context: {
        hasModule: !!loadedTerminalModule,
        hasUseStripeTerminal: !!(loadedTerminalModule as { useStripeTerminal?: unknown })
          ?.useStripeTerminal,
      },
    });
  } catch (error) {
    logger.error("[useStripeTerminal] Failed to load SDK module", {
      context: { error: error instanceof Error ? error.message : String(error) },
    });
    sdkUnavailableErrorCode = TERMINAL_ERROR_CODES.NATIVE_MODULES_FAILED;
  }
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

  // Call the SDK hook if available - this is always called in the same order
  // When loadedTerminalModule is null, we skip this hook call entirely at the module level
  if (!loadedTerminalModule) {
    return null;
  }

  return loadedTerminalModule.useStripeTerminal({
    onUpdateDiscoveredReaders,
    onDidChangeConnectionStatus,
  });
}

export function useStripeTerminal(options: UseStripeTerminalOptions = {}): UseStripeTerminalResult {
  const { autoFetchConfig = true, autoInitialize = false } = options;
  const queryClient = useQueryClient();

  // Refs (declared before other hooks to maintain hook order)
  const discoveredReadersRef = useRef<ReaderType[]>([]);
  const currentPaymentIntentRef = useRef<TerminalPaymentIntentType | null>(null);

  // Call internal SDK hook wrapper (always called for consistent hook order)
  const sdkHook = useTerminalSDKInternal(discoveredReadersRef);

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
    logger.info("[initializeTerminal] Starting terminal initialization...", {
      context: {
        hasLoadedModule: !!loadedTerminalModule,
        sdkUnavailableErrorCode,
        isEnabled,
        isTestMode,
        isSDKInitialized,
      },
    });

    // Check if SDK is available first
    if (!loadedTerminalModule) {
      const errorCode = sdkUnavailableErrorCode || TERMINAL_ERROR_CODES.NATIVE_MODULES_FAILED;
      const error = "Tap to Pay requires a development build with native modules.";
      logger.warn("[initializeTerminal] SDK not available", { context: { errorCode } });
      setConnectionError(error);
      setConnectionStatus("error");
      return { success: false, error, errorCode };
    }

    if (!isEnabled) {
      const errorCode = TERMINAL_ERROR_CODES.NOT_ENABLED;
      const error = "Stripe payments are not enabled";
      logger.warn("[initializeTerminal] Stripe not enabled");
      setConnectionError(error);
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
          logger.error("[initializeTerminal] SDK initialize failed", {
            context: { error: initError.message },
          });
          throw new Error(initError.message);
        }
        logger.info("[initializeTerminal] SDK initialized successfully");
        setIsSDKInitialized(true);
      } else {
        logger.info("[initializeTerminal] SDK already initialized, skipping");
      }

      // Step 2: Discover Tap to Pay readers (phone's NFC)
      setConnectionStatus("discovering");
      logger.info("[initializeTerminal] Step 2: Discovering readers...", {
        context: { discoveryMethod: "tapToPay", simulated: isTestMode },
      });

      const { error: discoverError } = await discoverReaders({
        discoveryMethod: "tapToPay",
        simulated: isTestMode,
      });

      if (discoverError) {
        logger.error("[initializeTerminal] Reader discovery failed", {
          context: { error: discoverError.message },
        });
        throw new Error(discoverError.message);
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
        return { success: false, error, errorCode };
      }

      logger.info("[initializeTerminal] Step 4: Connecting to reader...", {
        context: { readerId: reader.serialNumber },
      });

      const locationId = terminalConfig?.locationId;
      const { error: connectError } = await connectReader(
        {
          reader,
          locationId: locationId || undefined,
        },
        "tapToPay"
      );

      if (connectError) {
        logger.error("[initializeTerminal] Reader connection failed", {
          context: { error: connectError.message },
        });
        throw new Error(connectError.message);
      }

      setConnectionStatus("connected");
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      logger.info("[initializeTerminal] Terminal connected successfully");
      return { success: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to initialize terminal";
      logger.error("[initializeTerminal] Initialization failed", { context: { error: message } });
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

      if (connectionStatus !== "connected" || !connectedReader) {
        // Try to initialize first
        const initResult = await initializeTerminal();
        if (!initResult.success) {
          // Return the actual error from initializeTerminal with error code for i18n
          return {
            success: false,
            error: initResult.error || "Terminal connection failed. Please try again.",
            errorCode: initResult.errorCode || TERMINAL_ERROR_CODES.CONNECTION_FAILED,
          };
        }
      }

      // Reset state
      setPaymentStatus("creating");
      setPaymentError(null);
      setLastPaymentAmount(null);

      try {
        // Step 1: Create payment intent on backend
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
          throw new Error(retrieveError?.message || "Failed to retrieve payment intent");
        }

        // Store SDK payment intent reference
        currentPaymentIntentRef.current = sdkPaymentIntent;

        // Step 3: Collect payment method (NFC tap)
        setPaymentStatus("collecting");
        logger.info("Waiting for NFC tap");

        const { paymentIntent: collectedPI, error: collectError } = await collectPaymentMethod({
          paymentIntent: sdkPaymentIntent,
        });

        if (collectError) {
          throw new Error(collectError.message);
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
          throw new Error(confirmError.message);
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

        return {
          success: true,
          paymentIntentId: paymentIntent.id,
          amountCaptured: result.amountCaptured,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Payment failed";
        logger.error("Payment failed", { context: { error: message } });
        setPaymentError(message);
        setPaymentStatus("failed");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

        // Clear refs on error
        currentPaymentIntentRef.current = null;

        return { success: false, error: message };
      }
    },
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
        logger.error("Failed to cancel SDK payment collection", { context: { error } });
      }
    }

    // Cancel on backend if we have a payment intent
    if (currentPaymentIntent) {
      try {
        await cancelPaymentMutation.mutateAsync(currentPaymentIntent.stripePaymentIntentId);
      } catch (error) {
        logger.error("Failed to cancel payment on backend", { context: { error } });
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
      logger.info("Reader disconnected");
    } catch (error) {
      logger.error("Failed to disconnect reader", { context: { error } });
    }
  }, [disconnectReaderSDK]);

  /**
   * Refetch configuration
   */
  const refetchConfig = useCallback(() => {
    configQuery.refetch();
    terminalConfigQuery.refetch();
  }, [configQuery, terminalConfigQuery]);

  // ============================================
  // EFFECTS
  // ============================================

  // Auto-initialize terminal if requested
  useEffect(() => {
    if (autoInitialize && isEnabled && connectionStatus === "disconnected") {
      initializeTerminal();
    }
  }, [autoInitialize, isEnabled, connectionStatus, initializeTerminal]);

  // Update connection status based on SDK's connectedReader
  useEffect(() => {
    if (connectedReader && connectionStatus !== "connected") {
      setConnectionStatus("connected");
    } else if (!connectedReader && connectionStatus === "connected") {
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
  };
}

// ============================================
// HELPER HOOKS (Re-export from useStripeConfig)
// ============================================

// Re-export non-native hooks from useStripeConfig for backwards compatibility
// These hooks don't require native modules and are safe in Expo Go
export { useStripeEnabled, usePaymentAmountDisplay } from "./useStripeConfig";

export default useStripeTerminal;
