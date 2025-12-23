/**
 * Root Layout
 * Sets up all providers: Theme, Query, Jotai, Navigation
 */

import "../global.css";

import { useEffect, useState, useRef, useCallback } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { Provider as JotaiProvider } from "jotai";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { Animated, View, StyleSheet, Image } from "react-native";

import { queryClient } from "@/services/query-client";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { tokenManager } from "@/api";

// Keep splash screen visible while loading
SplashScreen.preventAutoHideAsync();

/**
 * Theme-aware status bar component
 */
function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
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
 * Splash overlay that fades out quickly - no animation on the logo itself
 */
function AnimatedSplash({ onAnimationComplete }: { onAnimationComplete: () => void }) {
  const { colors } = useTheme();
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
        splashStyles.container,
        {
          backgroundColor: colors.background,
          opacity: fadeAnim,
        },
      ]}
    >
      <Image
        source={require("../assets/images/logo.png")}
        style={splashStyles.logo}
        resizeMode="contain"
      />
    </Animated.View>
  );
}

const splashStyles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  logo: {
    width: 150,
    height: 150,
  },
});

/**
 * Navigation stack with theme awareness
 */
function NavigationStack() {
  const { colors } = useTheme();
  const [showSplash, setShowSplash] = useState(true);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    // Hide native splash screen immediately
    SplashScreen.hideAsync();
  }, []);

  return (
    <View style={{ flex: 1 }}>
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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <JotaiProvider>
        <QueryClientProvider client={queryClient}>
          <SafeAreaProvider>
            <AuthInitializer>
              <NavigationStack />
            </AuthInitializer>
          </SafeAreaProvider>
        </QueryClientProvider>
      </JotaiProvider>
    </GestureHandlerRootView>
  );
}
