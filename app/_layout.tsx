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
import { persistOptions, syncPendingMutations, mutationQueue } from "@/services/offline";
import { ThemeProvider, useThemeMode, useStyles } from "@/styles";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useBiometricAuth } from "@/hooks/useBiometricAuth";
import { BiometricLockScreen } from "@/components/BiometricLockScreen";
import { LessonRatingGate } from "@/components/student";
import { StripeProvider } from "@/providers";
import { tokenManager } from "@/api";
import { useAtomValue } from "jotai";
import { languagePreferenceAtom } from "@/store";
import { setLocale, getDeviceLocale } from "@/i18n";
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
]);

// Suppress console errors for splash screen issues in development
if (__DEV__) {
  const originalConsoleError = console.error;
  console.error = (...args: unknown[]) => {
    const message = typeof args[0] === "string" ? args[0] : String(args[0] ?? "");
    if (message.includes("No native splash screen registered")) {
      return;
    }
    originalConsoleError.apply(console, args);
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

/**
 * Auth initialization component
 * Checks for stored tokens and initializes auth state
 */
function AuthInitializer({ children }: ChildrenProps): JSX.Element | null {
  const { setUser, setLoading } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);

  const initializeAuth = useCallback(async () => {
    try {
      const hasSession = await tokenManager.hasValidSession();

      if (hasSession) {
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
          });
        } else {
          // Token exists but no user data - clear and start fresh
          await tokenManager.clearAll();
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    } catch (error) {
      logger.error("Auth initialization error", { error });
      await tokenManager.clearAll();
      setLoading(false);
    } finally {
      setIsInitialized(true);
    }
  }, [setUser, setLoading]);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (!isInitialized) {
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
function BiometricGate({ children }: ChildrenProps): JSX.Element {
  const { isAuthenticated } = useAuth();
  const { isEnabled, isLocked, unlock } = useBiometricAuth();

  // Only show lock screen if user is authenticated, biometric is enabled, and app is locked
  const showLockScreen = isAuthenticated && isEnabled && isLocked;

  return (
    <>
      {children}
      {showLockScreen && <BiometricLockScreen onUnlock={unlock} />}
    </>
  );
}

// =============================================================================
// Splash Screen Animation
// =============================================================================

interface AnimatedSplashProps {
  onAnimationComplete: () => void;
}

/**
 * Splash overlay that slides out to the left
 * Creates a smooth transition effect like navigating to a new screen
 */
function AnimatedSplash({ onAnimationComplete }: AnimatedSplashProps): JSX.Element {
  const { colors } = useStyles();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const animationRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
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
      // Stop animation on unmount to prevent "no listeners" warning
      animationRef.current?.stop();
    };
  }, [slideAnim, onAnimationComplete]);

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
 */
function NavigationStack(): JSX.Element {
  const { colors } = useStyles();
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const screenOptions = useMemo(() => createBaseScreenOptions(colors), [colors]);

  useEffect(() => {
    // Hide native splash screen immediately
    SplashScreen.hideAsync().catch(() => {
      // Ignore error - happens during hot reload when splash screen isn't registered
    });
  }, []);

  return (
    <View style={styles.container}>
      <ThemedStatusBar />
      <Stack screenOptions={screenOptions}>{rootScreens.map(renderStackScreen)}</Stack>
      {showSplash && <AnimatedSplash onAnimationComplete={handleSplashComplete} />}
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
  return (
    <GestureHandlerRootView style={styles.container}>
      <SystemBackgroundSetter />
      <JotaiProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <SafeAreaProvider>
            <ThemeProvider>
              <StripeProvider>
                <LanguageInitializer>
                  <AuthInitializer>
                    <NetworkSyncHandler>
                      <PushNotificationInitializer>
                        <BiometricGate>
                          <LessonRatingGate>
                            <NavigationStack />
                          </LessonRatingGate>
                        </BiometricGate>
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
