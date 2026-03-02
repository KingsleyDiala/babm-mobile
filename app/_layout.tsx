/**
 * Root Layout
 * Sets up all providers: Theme, Query, Jotai, Navigation, Offline Support, Stripe
 *
 * Provider hierarchy (outermost to innermost):
 * 1. GestureHandlerRootView - Required for gesture-based navigation
 * 2. JotaiProvider - Global state management
 * 3. PersistQueryClientProvider - Server state with offline persistence
 * 4. SafeAreaProvider - Safe area insets
 * 5. ThemeProvider - Dark/light mode
 * 6. StripeProvider - Stripe SDK initialization
 * 7. LanguageInitializer - i18n locale setup
 * 8. AuthInitializer - Auth state restoration
 * 9. NetworkSyncHandler - Offline mutation sync
 * 10. PushNotificationInitializer - Push notification registration
 * 11. BiometricGate - Biometric lock screen overlay
 * 12. LessonRatingGate - Lesson rating prompt for students
 */

import { useEffect, useState, useRef, useCallback, useMemo, type ReactNode, type JSX } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Provider as JotaiProvider } from "jotai";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import {
  Animated,
  View,
  Image,
  StyleSheet,
  useColorScheme,
  LogBox,
  Dimensions,
  Easing,
} from "react-native";

import { queryClient } from "@/services/query-client";
import {
  persistOptions,
  syncPendingMutations,
  mutationQueue,
  notifyHydrationComplete,
  onQueryCacheHydrated,
  isQueryCacheHydrated,
} from "@/services/offline";
import { ThemeProvider, useThemeMode, useStyles } from "@/styles";
import { useAuth, performLocalLogoutCleanup } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useBiometricAuth } from "@/hooks/useBiometricAuth";
import { BiometricLockScreen } from "@/components/BiometricLockScreen";
import { LessonRatingGate } from "@/components/student";
import { StripeProvider } from "@/providers";
import { tokenManager, setOnSessionExpired } from "@/api";
import { useAtomValue, useSetAtom } from "jotai";
import { languagePreferenceAtom, clearAuthAtom } from "@/store";
import { setLocale, getDeviceLocale, useTranslation } from "@/i18n";
import { logger } from "@/utils/logger";
import {
  createBaseScreenOptions,
  rootScreens,
  type StackScreenConfig,
} from "@/utils/navigation-config";
import type { AccountRole } from "@/types";

// =============================================================================
// Constants
// =============================================================================

const { width: SCREEN_WIDTH } = Dimensions.get("window");

/** Light mode background color */
const LIGHT_BACKGROUND = "#E8EDF2";

/** Dark mode background color */
const DARK_BACKGROUND = "#121212";

/** Delay before push notification registration (ms) */
const PUSH_NOTIFICATION_DELAY = 2000;

/** Delay before splash slide-out animation (ms) */
const SPLASH_ANIMATION_DELAY = 200;

/** Duration of splash slide-out animation (ms) */
const SPLASH_ANIMATION_DURATION = 300;

// =============================================================================
// Warning Suppressions
// =============================================================================

// Suppress harmless warnings from React Native internals
LogBox.ignoreLogs([
  "Sending `onAnimatedValueUpdate` with no listeners registered",
  "No native splash screen registered",
  "Uncaught (in promise",
  // Expected on iOS Simulator - push notifications require real device
  "aps-environment",
  'no valid "aps-environment"',
  "[expo-notifications] Error encountered while updating server registration",
  // Suppress navigation warnings during logout transition
  "The action 'REPLACE' with payload",
  "was not handled by any navigator",
]);

// Suppress console errors for expected issues in development
if (__DEV__) {
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    const message = typeof args[0] === "string" ? args[0] : String(args[0] ?? "");
    // Suppress expected errors that clutter the console
    if (
      message === "null" || // Expected on app startup when no session exists
      message.includes("No native splash screen registered") ||
      message.includes("aps-environment") ||
      message.includes("[expo-notifications]") ||
      message.includes("entitlement string found") ||
      // Suppress navigation warnings during logout transition (dev-only warning)
      message.includes("The action 'REPLACE' with payload") ||
      message.includes("was not handled by any navigator")
    ) {
      return;
    }
    originalConsoleError.apply(console, args);
  };

  // Also suppress console.warn for these
  const originalConsoleWarn = console.warn;
  console.warn = (...args: unknown[]) => {
    const message = typeof args[0] === "string" ? args[0] : String(args[0] ?? "");
    if (
      message.includes("aps-environment") ||
      message.includes("[expo-notifications]") ||
      message.includes("entitlement string found")
    ) {
      return;
    }
    originalConsoleWarn.apply(console, args);
  };
}

// Keep splash screen visible while loading (wrapped to handle Expo Go)
SplashScreen.preventAutoHideAsync().catch(() => {
  // Ignore - splash screen may not be available in Expo Go
});

// =============================================================================
// Child Component Props Interface
// =============================================================================

interface ChildrenProps {
  children: ReactNode;
}

// =============================================================================
// System UI Components
// =============================================================================

/**
 * Sets the root view background color based on system color scheme
 * Prevents white flash during app launch in dark mode
 */
function SystemBackgroundSetter(): null {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const backgroundColor = colorScheme === "dark" ? DARK_BACKGROUND : LIGHT_BACKGROUND;
    SystemUI.setBackgroundColorAsync(backgroundColor);
  }, [colorScheme]);

  return null;
}

/**
 * Theme-aware status bar component
 * Automatically adjusts status bar style based on current theme
 */
function ThemedStatusBar(): JSX.Element {
  const { isDark } = useThemeMode();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

// =============================================================================
// Initialization State (Module-Level)
// =============================================================================

/**
 * Module-level flag to track if auth has been initialized.
 * This survives React StrictMode remounts and prevents double initialization.
 */
let _authInitialized = false;

/**
 * Module-level flag to track if we've subscribed to cache hydration.
 * Prevents duplicate subscriptions on StrictMode remounts.
 */
let _cacheHydrationSubscribed = false;

/**
 * Module-level flag to track if the app is fully ready.
 * This means auth is initialized, cache is hydrated, and initial navigation is complete.
 */
let _appFullyReady = false;

/**
 * Module-level flag to track if splash has been hidden.
 * Once hidden, splash should never show again even on component remount.
 */
let _splashHidden = false;

/**
 * Listeners waiting for app to be ready.
 */
const _appReadyListeners: Array<() => void> = [];

/**
 * Mark the app as fully ready and notify listeners.
 */
function setAppReady(): void {
  if (_appFullyReady) return;
  _appFullyReady = true;
  _appReadyListeners.forEach((listener) => listener());
  _appReadyListeners.length = 0;
}

/**
 * Subscribe to app ready event.
 * If already ready, callback is invoked immediately.
 */
function onAppReady(callback: () => void): () => void {
  if (_appFullyReady) {
    callback();
    return () => {};
  }
  _appReadyListeners.push(callback);
  return () => {
    const index = _appReadyListeners.indexOf(callback);
    if (index > -1) {
      _appReadyListeners.splice(index, 1);
    }
  };
}

/**
 * Check if app is fully ready.
 */
function isAppReady(): boolean {
  return _appFullyReady;
}

// =============================================================================
// Initialization Components
// =============================================================================

/**
 * Language initialization component
 * Applies persisted language preference on app start
 */
function LanguageInitializer({ children }: ChildrenProps): JSX.Element {
  const languagePreference = useAtomValue(languagePreferenceAtom);

  useEffect(() => {
    const actualLocale = languagePreference === "system" ? getDeviceLocale() : languagePreference;
    setLocale(actualLocale);
  }, [languagePreference]);

  return <>{children}</>;
}

/** Delay after auth + cache ready before marking app as fully ready (ms) */
const APP_READY_DELAY = 300;

/**
 * Auth initialization component
 * Checks for stored tokens and initializes auth state
 * Also waits for query cache hydration to prevent "reload" effect
 *
 * This component now:
 * 1. Waits for auth initialization
 * 2. Waits for cache hydration
 * 3. Renders children (which includes NavigationStack with navigation logic)
 * 4. After a delay, signals that app is fully ready (splash can hide)
 */
function AuthInitializer({ children }: ChildrenProps): JSX.Element | null {
  const { setUser, setLoading } = useAuth();
  const clearAuth = useSetAtom(clearAuthAtom);
  // Initialize state from module-level flags to survive StrictMode remounts
  const [isAuthInitialized, setIsAuthInitialized] = useState(_authInitialized);
  const [isCacheHydrated, setIsCacheHydrated] = useState(isQueryCacheHydrated());

  // Register session-expired callback so the API client can perform full cleanup
  // when token refresh fails (e.g., admin revoked mobile sessions).
  // Skips API calls since the backend already revoked sessions and cleared push token.
  useEffect(() => {
    setOnSessionExpired(() => {
      logger.auth("Session expired — performing local cleanup and clearing auth state");
      clearAuth(); // Clear auth state immediately to prevent stale UI
      performLocalLogoutCleanup().catch((err) =>
        logger.warn("Local cleanup error during forced logout", { context: { error: err } })
      );
    });
    return () => setOnSessionExpired(null);
  }, [clearAuth]);

  // Subscribe to cache hydration completion (only once globally)
  useEffect(() => {
    // Skip if already subscribed (prevents duplicate subscriptions on StrictMode remount)
    if (_cacheHydrationSubscribed) {
      // If already hydrated, sync state
      if (isQueryCacheHydrated() && !isCacheHydrated) {
        setIsCacheHydrated(true);
      }
      return;
    }

    _cacheHydrationSubscribed = true;

    // Subscribe but don't unsubscribe - we want to keep the subscription alive
    onQueryCacheHydrated(() => {
      setIsCacheHydrated(true);
    });
  }, [isCacheHydrated]);

  const initializeAuth = useCallback(async () => {
    // On hot reload, Jotai atoms reset to initial state (isLoading: true) but
    // module-level _authInitialized persists. Re-run init to restore user data
    // into the fresh atom, but skip if this is just a StrictMode remount where
    // atoms are still intact.
    if (_authInitialized) {
      setIsAuthInitialized(true);
      // Restore user from secure store since atoms have reset
      try {
        const userData = await tokenManager.getUserData();
        if (userData) {
          setUser({
            id: userData.id,
            entityId: userData.entityId,
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            role: userData.role as AccountRole,
            userType: userData.userType,
            profileImage: userData.profileImage,
            onboardingCompletedAt: userData.onboardingCompletedAt || null,
          });
        } else {
          setLoading(false);
        }
      } catch (error) {
        logger.warn("Failed to restore user data on hot reload", {
          context: { error: error instanceof Error ? error.message : String(error) },
        });
        setLoading(false);
      }
      return;
    }

    try {
      const hasSession = await tokenManager.hasValidSession();

      if (hasSession) {
        const userData = await tokenManager.getUserData();
        if (userData) {
          // Check if we have an access token
          const accessToken = await tokenManager.getAccessToken();

          if (!accessToken) {
            // No access token but have refresh token - try to refresh
            // This is handled silently; if refresh fails, clear session
            logger.debug("No access token, will refresh on first API call");
          }

          setUser({
            id: userData.id,
            entityId: userData.entityId,
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            role: userData.role as AccountRole,
            userType: userData.userType,
            profileImage: userData.profileImage,
            onboardingCompletedAt: userData.onboardingCompletedAt || null,
          });
        } else {
          // Token exists but no user data - clear and start fresh
          await tokenManager.clearAll();
          setLoading(false);
        }
      } else {
        // No valid session - clear any partial data and show login
        await tokenManager.clearAll();
        setLoading(false);
      }
    } catch (error) {
      logger.error("Auth initialization error", { error });
      await tokenManager.clearAll();
      setLoading(false);
    } finally {
      _authInitialized = true;
      setIsAuthInitialized(true);
    }
  }, [setUser, setLoading]);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // When both auth and cache are ready, wait a bit for navigation to settle,
  // then signal that the app is fully ready
  useEffect(() => {
    if (isAuthInitialized && isCacheHydrated && !_appFullyReady) {
      const timer = setTimeout(() => {
        setAppReady();
      }, APP_READY_DELAY);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isAuthInitialized, isCacheHydrated]);

  // Wait for BOTH auth initialization AND cache hydration before rendering children
  // This prevents the "reload" effect caused by cache hydration completing after navigation
  if (!isAuthInitialized || !isCacheHydrated) {
    return null;
  }

  return <>{children}</>;
}

/**
 * Push notification initialization component
 * Registers for push notifications when user is authenticated
 */
function PushNotificationInitializer({ children }: ChildrenProps): JSX.Element {
  const { isAuthenticated, isLoading } = useAuth();
  const { registerForPushNotifications } = usePushNotifications({});

  useEffect(() => {
    if (!isAuthenticated || isLoading) {
      return;
    }

    // Small delay to ensure app is fully initialized
    const timer = setTimeout(() => {
      registerForPushNotifications();
    }, PUSH_NOTIFICATION_DELAY);

    return () => clearTimeout(timer);
  }, [isAuthenticated, isLoading, registerForPushNotifications]);

  return <>{children}</>;
}

// =============================================================================
// Network & Security Components
// =============================================================================

/**
 * Network sync handler component
 * Automatically syncs pending mutations when coming back online
 */
function NetworkSyncHandler({ children }: ChildrenProps): JSX.Element {
  const { isOnline } = useNetworkStatus();
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    // Check if we're coming back online after being offline
    if (isOnline && wasOfflineRef.current) {
      if (mutationQueue.hasPending()) {
        syncPendingMutations().catch((error) => {
          logger.error("Sync failed", { error });
        });
      }
    }

    wasOfflineRef.current = !isOnline;
  }, [isOnline]);

  return <>{children}</>;
}

/**
 * Biometric lock gate component
 * Shows lock screen overlay when biometric auth is enabled and app is locked
 */
/**
 * Lesson rating overlay component
 * Renders the rating sheet as a sibling to NavigationStack
 * to prevent re-render cascades when rating state changes
 *
 * Note: We use LessonRatingGate with an empty fragment as children
 * since the sheet is rendered as a sibling inside the component
 */
function LessonRatingOverlay(): JSX.Element {
  return (
    <LessonRatingGate>
      <></>
    </LessonRatingGate>
  );
}

/**
 * Biometric lock screen overlay component
 * Renders as a sibling to NavigationStack to prevent re-render cascades
 * when biometric async operations complete.
 *
 * This is the SINGLE orchestrator for biometric auth:
 * - Detects when isLocked transitions false→true
 * - Auto-triggers Face ID after a short delay (so the opaque lock screen renders first)
 * - Passes all props to the pure-presentation BiometricLockScreen
 */
function BiometricLockOverlay(): JSX.Element | null {
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const { isEnabled, isLocked, isAuthenticating, biometricType, biometricTypeName, authenticate } =
    useBiometricAuth();

  // Track lock transitions to auto-prompt only once per lock event
  const prevIsLockedRef = useRef(false);
  const hasAutoPromptedRef = useRef(false);

  // Only show lock screen if user is authenticated, biometric is enabled, and app is locked
  const showLockScreen = isAuthenticated && isEnabled && isLocked;

  // Auto-prompt Face ID when isLocked transitions false→true
  // The 300ms delay ensures the opaque lock screen renders before the system dialog appears
  useEffect(() => {
    if (isLocked && !prevIsLockedRef.current) {
      // false→true transition: reset auto-prompt flag
      hasAutoPromptedRef.current = false;
    }
    prevIsLockedRef.current = isLocked;

    if (!showLockScreen || hasAutoPromptedRef.current) {
      return;
    }

    hasAutoPromptedRef.current = true;

    const timer = setTimeout(() => {
      authenticate(t("security.biometric.unlockPrompt"));
    }, 300);

    return () => clearTimeout(timer);
  }, [showLockScreen, isLocked, authenticate, t]);

  const handleAuthenticate = useCallback(() => {
    authenticate(t("security.biometric.unlockPrompt"));
  }, [authenticate, t]);

  if (!showLockScreen) {
    return null;
  }

  return (
    <BiometricLockScreen
      onAuthenticate={handleAuthenticate}
      isAuthenticating={isAuthenticating}
      biometricType={biometricType}
      biometricTypeName={biometricTypeName}
    />
  );
}

// =============================================================================
// Splash Screen Animation
// =============================================================================

interface AnimatedSplashProps {
  /** Whether the app is ready and splash should animate out */
  isReady: boolean;
  /** Callback when animation completes */
  onAnimationComplete: () => void;
}

/**
 * Splash overlay that slides out to the left
 * Creates a smooth transition effect like navigating to a new screen
 *
 * The splash stays visible until isReady becomes true, then animates out.
 * This ensures the user never sees partial loading states.
 */
function AnimatedSplash({ isReady, onAnimationComplete }: AnimatedSplashProps): JSX.Element {
  const { colors } = useStyles();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);
  const hasStartedAnimation = useRef(false);

  // Start animation when ready
  useEffect(() => {
    // Skip if already animated or splash was already hidden globally
    if (!isReady || hasStartedAnimation.current || _splashHidden) return;

    hasStartedAnimation.current = true;

    const timer = setTimeout(() => {
      animationRef.current = Animated.timing(slideAnim, {
        toValue: -SCREEN_WIDTH,
        duration: SPLASH_ANIMATION_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      });
      animationRef.current.start(({ finished }) => {
        if (finished) {
          onAnimationComplete();
        }
      });
    }, SPLASH_ANIMATION_DELAY);

    return () => {
      clearTimeout(timer);
      animationRef.current?.stop();
    };
  }, [isReady, slideAnim, onAnimationComplete]);

  const animatedStyle = useMemo(
    () => [
      styles.splashContainer,
      {
        backgroundColor: colors.background,
        transform: [{ translateX: slideAnim }],
      },
    ],
    [colors.background, slideAnim]
  );

  return (
    <Animated.View style={animatedStyle}>
      <Image
        source={require("../assets/images/logo.png")}
        style={styles.splashLogo}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

// =============================================================================
// Navigation Stack
// =============================================================================

/**
 * Renders a Stack.Screen component from configuration
 */
function renderStackScreen(screen: StackScreenConfig): JSX.Element {
  return <Stack.Screen key={screen.name} name={screen.name} options={screen.options} />;
}

/**
 * Navigation stack with theme awareness
 * Main navigation container for the app
 *
 * The splash screen stays visible until the app signals it's fully ready.
 * This prevents the "reload" effect where the user sees partial loading states.
 */
function NavigationStack(): JSX.Element {
  const { colors } = useStyles();
  // Track if app is ready (auth + cache + navigation settled)
  const [isReady, setIsReady] = useState(isAppReady());
  // Track if splash should still be visible
  // Initialize from module-level flag to prevent splash showing again on remount
  const [showSplash, setShowSplash] = useState(!_splashHidden);

  // Subscribe to app ready event
  useEffect(() => {
    // If already ready, update state immediately
    if (_appFullyReady) {
      setIsReady(true);
      return;
    }

    const unsubscribe = onAppReady(() => {
      setIsReady(true);
    });

    return unsubscribe;
  }, []);

  const handleSplashComplete = useCallback(() => {
    _splashHidden = true;
    setShowSplash(false);
  }, []);

  const screenOptions = useMemo(() => createBaseScreenOptions(colors), [colors]);

  useEffect(() => {
    // Hide native splash screen immediately - our custom splash will take over
    SplashScreen.hideAsync().catch(() => {
      // Ignore error - happens during hot reload when splash screen isn't registered
    });
  }, []);

  return (
    <View style={styles.container}>
      <ThemedStatusBar />
      <Stack screenOptions={screenOptions}>{rootScreens.map(renderStackScreen)}</Stack>
      {showSplash && (
        <AnimatedSplash isReady={isReady} onAnimationComplete={handleSplashComplete} />
      )}
    </View>
  );
}

// =============================================================================
// Root Layout Component
// =============================================================================

/**
 * Root Layout Component
 * Wraps app with all necessary providers including offline persistence
 *
 * This is the entry point for the entire application's component tree.
 * All providers are ordered specifically to ensure proper dependency resolution.
 */
export default function RootLayout(): JSX.Element {
  // Callback for when query cache hydration completes
  const handleCacheHydrationSuccess = useCallback(() => {
    notifyHydrationComplete();
  }, []);

  return (
    <GestureHandlerRootView style={styles.container}>
      <SystemBackgroundSetter />
      <JotaiProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={persistOptions}
          onSuccess={handleCacheHydrationSuccess}
        >
          <SafeAreaProvider>
            <ThemeProvider>
              <StripeProvider>
                <LanguageInitializer>
                  <AuthInitializer>
                    <NetworkSyncHandler>
                      <PushNotificationInitializer>
                        {/* NavigationStack is NOT wrapped by LessonRatingGate or BiometricGate
                            to prevent re-render cascades from their async state updates.
                            Instead, they render as siblings. */}
                        <NavigationStack />
                        <LessonRatingOverlay />
                        <BiometricLockOverlay />
                      </PushNotificationInitializer>
                    </NetworkSyncHandler>
                  </AuthInitializer>
                </LanguageInitializer>
              </StripeProvider>
            </ThemeProvider>
          </SafeAreaProvider>
        </PersistQueryClientProvider>
      </JotaiProvider>
    </GestureHandlerRootView>
  );
}

// =============================================================================
// Styles
// =============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  splashContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 50,
  },
  splashLogo: {
    width: 150,
    height: 150,
  },
});
