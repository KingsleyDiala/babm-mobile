/**
 * Root Layout
 * Sets up all providers: Theme, Query, Jotai, Navigation
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { Provider as JotaiProvider } from "jotai";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { Animated, View, Image, StyleSheet, useColorScheme } from "react-native";
import Toast from "react-native-toast-message";

import { queryClient } from "@/services/query-client";
import { ThemeProvider, useThemeMode, useStyles } from "@/styles";
import { useAuth } from "@/hooks/useAuth";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { tokenManager } from "@/api";
import { useAtomValue } from "jotai";
import { languagePreferenceAtom } from "@/store";
import { setLocale, getDeviceLocale } from "@/i18n";

// Keep splash screen visible while loading
SplashScreen.preventAutoHideAsync();

// Dark mode colors
const LIGHT_BACKGROUND = "#E8EDF2";
const DARK_BACKGROUND = "#121212";

/**
 * Sets the root view background color based on system color scheme
 * This prevents white flash during app launch in dark mode
 */
function SystemBackgroundSetter() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const backgroundColor = colorScheme === "dark" ? DARK_BACKGROUND : LIGHT_BACKGROUND;
    SystemUI.setBackgroundColorAsync(backgroundColor);
  }, [colorScheme]);

  return null;
}

/**
 * Theme-aware status bar component
 */
function ThemedStatusBar() {
  const { isDark } = useThemeMode();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

/**
 * Language initialization component
 * Applies persisted language preference on app start
 */
function LanguageInitializer({ children }: { children: React.ReactNode }) {
  const languagePreference = useAtomValue(languagePreferenceAtom);

  useEffect(() => {
    // Apply the persisted language preference
    const actualLocale = languagePreference === "system" ? getDeviceLocale() : languagePreference;
    setLocale(actualLocale);
  }, [languagePreference]);

  return <>{children}</>;
}

/**
 * Auth initialization component
 * Checks for stored tokens and initializes auth state
 */
function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { setUser, setLoading } = useAuth();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    async function initializeAuth() {
      try {
        // Check for stored session
        const hasSession = await tokenManager.hasValidSession();

        if (hasSession) {
          // Get stored user data
          const userData = await tokenManager.getUserData();
          if (userData) {
            setUser({
              id: userData.id,
              entityId: userData.entityId,
              email: userData.email,
              firstName: userData.firstName,
              lastName: userData.lastName,
              role: userData.role as import("@/types").AccountRole,
              userType: userData.userType,
            });
          } else {
            // Token exists but no user data - clear and start fresh
            await tokenManager.clearAll();
            setLoading(false);
          }
        } else {
          // No stored session
          setLoading(false);
        }
      } catch (error) {
        console.error("Auth initialization error:", error);
        // On error, clear everything and start fresh
        await tokenManager.clearAll();
        setLoading(false);
      } finally {
        setIsInitialized(true);
      }
    }

    initializeAuth();
  }, [setUser, setLoading]);

  // Don't render children until auth is initialized
  if (!isInitialized) {
    return null;
  }

  return <>{children}</>;
}

/**
 * Push notification initialization component
 * Registers for push notifications when user is authenticated
 */
function PushNotificationInitializer({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  // Set up push notification listeners and register when authenticated
  const { registerForPushNotifications } = usePushNotifications({
    onNotificationReceived: (notification) => {
      // Show a toast when notification is received in foreground
      Toast.show({
        type: "info",
        text1: notification.request.content.title || "Benachrichtigung",
        text2: notification.request.content.body || "",
        position: "top",
        visibilityTime: 4000,
      });
    },
  });

  // Register for push notifications when user becomes authenticated
  useEffect(() => {
    if (!isAuthenticated || isLoading) {
      return;
    }

    // Small delay to ensure app is fully initialized
    const timer = setTimeout(() => {
      registerForPushNotifications();
    }, 2000);

    return () => clearTimeout(timer);
  }, [isAuthenticated, isLoading, registerForPushNotifications]);

  return <>{children}</>;
}

/**
 * Splash overlay that fades out quickly - no animation on the logo itself
 */
function AnimatedSplash({ onAnimationComplete }: { onAnimationComplete: () => void }) {
  const { colors } = useStyles();
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Quick fade out after brief delay
    const timer = setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }).start(() => {
        onAnimationComplete();
      });
    }, 200);

    return () => clearTimeout(timer);
  }, [fadeAnim, onAnimationComplete]);

  return (
    <Animated.View
      style={[
        styles.splashContainer,
        {
          backgroundColor: colors.background,
          opacity: fadeAnim,
        },
      ]}
    >
      <Image
        source={require("../assets/images/logo.png")}
        style={styles.splashLogo}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

/**
 * Navigation stack with theme awareness
 */
function NavigationStack() {
  const { colors } = useStyles();
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    // Hide native splash screen immediately
    // Wrapped in try-catch to handle hot reload scenarios
    SplashScreen.hideAsync().catch(() => {
      // Ignore error - happens during hot reload when splash screen isn't registered
    });
  }, []);

  return (
    <View style={styles.container}>
      <ThemedStatusBar />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
          animation: "slide_from_right",
          gestureEnabled: true,
          gestureDirection: "horizontal",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen
          name="(auth)"
          options={{
            animation: "slide_from_right",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="(student)"
          options={{
            animation: "slide_from_right",
            gestureEnabled: false,
          }}
        />
        <Stack.Screen
          name="(instructor)"
          options={{
            animation: "slide_from_right",
            gestureEnabled: false,
          }}
        />
      </Stack>
      {showSplash && <AnimatedSplash onAnimationComplete={handleSplashComplete} />}
    </View>
  );
}

/**
 * Root Layout Component
 */
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SystemBackgroundSetter />
      <JotaiProvider>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <ThemeProvider>
              <LanguageInitializer>
                <AuthInitializer>
                  <PushNotificationInitializer>
                    <NavigationStack />
                  </PushNotificationInitializer>
                </AuthInitializer>
              </LanguageInitializer>
            </ThemeProvider>
          </SafeAreaProvider>
        </QueryClientProvider>
      </JotaiProvider>
      <Toast />
    </GestureHandlerRootView>
  );
}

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
