/**
 * Centralized Stripe SDK Loader
 *
 * This module provides a single place for loading the Stripe SDK modules,
 * handling Expo Go detection, and providing type-safe access to SDK functions.
 *
 * This eliminates duplicate SDK loading patterns across multiple files.
 */

import Constants from "expo-constants";

/**
 * Check if we're running in Expo Go (no native module support)
 */
export const isExpoGo = Constants.appOwnership === "expo";

// ============================================
// STRIPE REACT NATIVE SDK
// ============================================

/**
 * Types for Stripe SDK (to avoid static imports)
 */
export type InitPaymentSheetFn = (params: {
  merchantDisplayName: string;
  customerId: string;
  customerEphemeralKeySecret: string;
  paymentIntentClientSecret: string;
  defaultBillingDetails?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: { country?: string };
  };
  allowsDelayedPaymentMethods?: boolean;
  applePay?: { merchantCountryCode: string };
  googlePay?: { merchantCountryCode: string; testEnv?: boolean };
}) => Promise<{ error?: { message: string } }>;

export type PresentPaymentSheetFn = () => Promise<{
  error?: { code: string; message: string };
  paymentOption?: { label: string; image: string };
}>;

export type StripeConfirmPaymentFn = (
  clientSecret: string,
  params?: {
    paymentMethodType?: string;
    paymentMethodData?: {
      paymentMethodId?: string;
      billingDetails?: {
        email?: string;
        name?: string;
        address?: {
          country?: string;
        };
      };
    };
  },
  options?: {
    setupFutureUsage?: string;
  }
) => Promise<{
  error?: { message: string; code?: string };
  paymentIntent?: { id: string };
}>;

/**
 * Platform Pay types (Apple Pay / Google Pay)
 */
export type PlatformPayCartItem = {
  label: string;
  amount: string;
  paymentType?: "Immediate" | "Recurring" | "Deferred" | "AutomaticReload";
};

export type ConfirmPlatformPayPaymentFn = (
  clientSecret: string,
  params: {
    applePay?: {
      cartItems: PlatformPayCartItem[];
      merchantCountryCode: string;
      currencyCode: string;
      requiredBillingContactFields?: string[];
    };
    googlePay?: {
      testEnv?: boolean;
      merchantName: string;
      merchantCountryCode: string;
      currencyCode: string;
      billingAddressConfig?: {
        isRequired?: boolean;
        format?: "MIN" | "FULL";
      };
    };
  }
) => Promise<{
  error?: { code: string; message: string };
  paymentIntent?: { id: string };
}>;

export type IsPlatformPaySupportedFn = (params?: {
  googlePay?: { testEnv?: boolean };
}) => Promise<boolean>;

/**
 * Full Stripe SDK module type
 */
export type StripeSDKModule = {
  useStripe: () => {
    confirmPayment: StripeConfirmPaymentFn;
    initPaymentSheet: InitPaymentSheetFn;
    presentPaymentSheet: PresentPaymentSheetFn;
  };
  usePlatformPay: () => {
    isPlatformPaySupported: boolean;
    confirmPlatformPayPayment: ConfirmPlatformPayPaymentFn;
  };
  PlatformPay: {
    isSupported: IsPlatformPaySupportedFn;
  };
  StripeProvider: React.ComponentType<{
    publishableKey: string;
    merchantIdentifier?: string;
    urlScheme?: string;
    children: React.ReactNode;
  }>;
  handleURLCallback: (url: string) => boolean;
};

/**
 * Lazy-loaded Stripe SDK module
 * Only loaded when native modules are available (not in Expo Go)
 */
let stripeModule: StripeSDKModule | null = null;
let loadAttempted = false;

/**
 * Get the Stripe SDK module
 * @returns The Stripe SDK module, or null if not available (Expo Go or native module issues)
 */
export function getStripeSDK(): StripeSDKModule | null {
  if (isExpoGo) return null;

  if (!loadAttempted) {
    loadAttempted = true;
    try {
      stripeModule = require("@stripe/stripe-react-native");
    } catch {
      stripeModule = null;
    }
  }

  return stripeModule;
}

/**
 * Check if the Stripe SDK is available
 * @returns true if the SDK was loaded successfully
 */
export function isStripeSDKAvailable(): boolean {
  return getStripeSDK() !== null;
}

// ============================================
// STRIPE TERMINAL SDK
// ============================================

/**
 * Types for Stripe Terminal SDK
 */
export type TerminalReaderType = {
  serialNumber?: string;
  // Add other properties as needed
};

export type TerminalPaymentIntentType = {
  id: string;
  // Add other properties as needed
};

export type TerminalSDKHookOptions = {
  onUpdateDiscoveredReaders?: (readers: TerminalReaderType[]) => void;
  onDidChangeConnectionStatus?: (status: string) => void;
  /** Apple TTPOi req 1.6: Fires when the user accepts T&C through the native Apple UI */
  onDidAcceptTermsOfService?: () => void;
};

export type TerminalSDKError = {
  message?: string;
  code?: string;
  declineCode?: string;
  localizedMessage?: string;
  [key: string]: unknown;
};

export type TerminalSDKHook = {
  initialize: () => Promise<{ error?: TerminalSDKError }>;
  discoverReaders: (params: {
    discoveryMethod: string | number;
    simulated?: boolean;
  }) => Promise<{ error?: TerminalSDKError }>;
  connectReader: (
    params: {
      reader: TerminalReaderType;
      locationId?: string;
      /** Apple TTPOi req 1.6: Permit SDK to present Apple T&C natively */
      tosAcceptancePermitted?: boolean;
    },
    method: string | number
  ) => Promise<{ error?: TerminalSDKError }>;
  disconnectReader: () => Promise<void>;
  collectPaymentMethod: (params: {
    paymentIntent: TerminalPaymentIntentType;
  }) => Promise<{ paymentIntent?: TerminalPaymentIntentType; error?: TerminalSDKError }>;
  confirmPaymentIntent: (params: {
    paymentIntent: TerminalPaymentIntentType;
  }) => Promise<{ error?: TerminalSDKError }>;
  cancelCollectPaymentMethod: () => Promise<void>;
  connectedReader: TerminalReaderType | null;
  retrievePaymentIntent: (
    clientSecret: string
  ) => Promise<{ paymentIntent?: TerminalPaymentIntentType; error?: TerminalSDKError }>;
};

export type TerminalSDKModule = {
  useStripeTerminal: (options: TerminalSDKHookOptions) => TerminalSDKHook;
  DiscoveryMethod?: {
    BluetoothScan: string;
    Internet: string;
    TapToPay?: string;
    LocalMobile?: string;
  };
  StripeTerminalProvider?: React.ComponentType<{
    children: React.ReactNode;
  }>;
};

/**
 * Lazy-loaded Terminal SDK module
 */
let terminalModule: TerminalSDKModule | null = null;
let terminalLoadAttempted = false;

/**
 * Get the Stripe Terminal SDK module
 * @returns The Terminal SDK module, or null if not available
 */
export function getStripeTerminalSDK(): TerminalSDKModule | null {
  if (isExpoGo) return null;

  if (!terminalLoadAttempted) {
    terminalLoadAttempted = true;
    try {
      terminalModule = require("@stripe/stripe-terminal-react-native");
    } catch {
      terminalModule = null;
    }
  }

  return terminalModule;
}

/**
 * Check if the Stripe Terminal SDK is available
 * @returns true if the Terminal SDK was loaded successfully
 */
export function isStripeTerminalSDKAvailable(): boolean {
  return getStripeTerminalSDK() !== null;
}

/**
 * Get the DiscoveryMethod enum from the Terminal SDK
 * @returns The DiscoveryMethod enum, or null if not available
 */
export function getTerminalDiscoveryMethod(): TerminalSDKModule["DiscoveryMethod"] | null {
  const sdk = getStripeTerminalSDK();
  return sdk?.DiscoveryMethod || null;
}
