/**
 * AuthGuard Component
 * Protects screens by redirecting unauthenticated users to login
 */

import { useEffect } from "react";
import { router } from "expo-router";
import { View, ActivityIndicator, StyleSheet } from "react-native";

import { useAuth } from "@/hooks/useAuth";
import { useStyles } from "@/styles";

interface AuthGuardProps {
  children: React.ReactNode;
}

/**
 * Wrapper component that protects routes requiring authentication
 * Redirects to login screen if user is not authenticated
 *
 * @example
 * ```tsx
 * export default function ProtectedLayout() {
 *   return (
 *     <AuthGuard>
 *       <Stack>...</Stack>
 *     </AuthGuard>
 *   );
 * }
 * ```
 */
export function AuthGuard({ children }: AuthGuardProps) {
  const { isAuthenticated, isLoading } = useAuth();
  const { colors } = useStyles();

  useEffect(() => {
    // Only redirect when we're done loading and user is not authenticated
    if (!isLoading && !isAuthenticated) {
      router.replace("/(auth)/login");
    }
  }, [isLoading, isAuthenticated]);

  // Show loading spinner while checking auth state
  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Don't render children if not authenticated (redirect will happen)
  if (!isAuthenticated) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // User is authenticated, render the protected content
  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default AuthGuard;
