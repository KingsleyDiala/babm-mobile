/**
 * Root Layout
 * Sets up all providers: Theme, Query, Jotai, Navigation
 */

import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClientProvider } from "@tanstack/react-query";
import { Provider as JotaiProvider } from "jotai";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";

import { queryClient } from "@/services/query-client";
import { useTheme } from "@/hooks/useTheme";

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
 * Navigation stack with theme awareness
 */
function NavigationStack() {
  const { colors, isDark } = useTheme();

  useEffect(() => {
    // Hide splash screen after layout is ready
    SplashScreen.hideAsync();
  }, []);

  return (
    <>
      <ThemedStatusBar />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.background,
          },
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" options={{ animation: "fade" }} />
        <Stack.Screen name="(student)" options={{ animation: "fade" }} />
        <Stack.Screen name="(instructor)" options={{ animation: "fade" }} />
      </Stack>
    </>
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
            <NavigationStack />
          </SafeAreaProvider>
        </QueryClientProvider>
      </JotaiProvider>
    </GestureHandlerRootView>
  );
}
