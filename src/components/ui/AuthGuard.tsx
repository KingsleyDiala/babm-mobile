/**
 * AuthGuard Component
 * Protects screens by redirecting unauthenticated users to login
 * and unauthorized users (wrong role) to their correct dashboard
 */

import { useEffect } from "react";
import { router, useRootNavigationState } from "expo-router";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import { ShieldAlert } from "lucide-react-native";

import { useAuth } from "@/hooks/useAuth";
import { useStyles } from "@/styles";
import { useTranslation } from "@/i18n";
import type { UserType } from "@/types";

interface AuthGuardProps {
  children: React.ReactNode;
  /** Required user type to access this route. If not specified, only checks authentication. */
  requiredRole?: UserType;
}

/**
 * Wrapper component that protects routes requiring authentication
 * Redirects to login screen if user is not authenticated
 * Redirects to correct dashboard if user has wrong role
 *
 * @example
 * ```tsx
 * // Basic auth protection (any authenticated user)
 * export default function ProtectedLayout() {
 *   return (
 *     <AuthGuard>
 *       <Stack>...</Stack>
 *     </AuthGuard>
 *   );
 * }
 *
 * // Role-specific protection (instructor only)
 * export default function InstructorLayout() {
 *   return (
 *     <AuthGuard requiredRole="instructor">
 *       <Stack>...</Stack>
 *     </AuthGuard>
 *   );
 * }
 * ```
 */
export function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { colors } = useStyles();
  const { t } = useTranslation();

  // Check if navigation is ready before attempting any navigation
  const rootNavigationState = useRootNavigationState();
  const navigationReady =
    rootNavigationState?.key !== null && rootNavigationState?.key !== undefined;

  useEffect(() => {
    // Wait for navigation to be ready and auth to finish loading
    // CRITICAL: Don't redirect until navigation is ready - prevents "route not found" errors
    if (!navigationReady || isLoading) return undefined;

    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      router.replace("/(auth)/login");
      return undefined;
    }

    // If role is required and user has wrong role, redirect to correct dashboard
    if (requiredRole && user?.userType !== requiredRole) {
      // Small delay to prevent navigation race conditions
      const timeout = setTimeout(() => {
        if (user?.userType === "student") {
          router.replace("/(student)/(tabs)" as never);
        } else if (user?.userType === "instructor") {
          router.replace("/(instructor)/(tabs)" as never);
        } else {
          // Fallback to login if userType is unknown
          router.replace("/(auth)/login");
        }
      }, 100);

      return () => clearTimeout(timeout);
    }

    return undefined;
  }, [navigationReady, isLoading, isAuthenticated, user?.userType, requiredRole]);

  // Show loading spinner while checking auth state or waiting for navigation
  if (isLoading || !navigationReady) {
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

  // If role is required and user has wrong role, show unauthorized message briefly
  if (requiredRole && user?.userType !== requiredRole) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.unauthorizedContent}>
          <View style={[styles.iconContainer, { backgroundColor: colors.error + "15" }]}>
            <ShieldAlert size={48} color={colors.error} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>{t("authGuard.unauthorized")}</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {t("authGuard.redirecting")}
          </Text>
          <ActivityIndicator size="small" color={colors.primary} style={styles.spinner} />
        </View>
      </View>
    );
  }

  // User is authenticated and has correct role, render the protected content
  return <>{children}</>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  unauthorizedContent: {
    alignItems: "center",
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    textAlign: "center",
    marginBottom: 24,
  },
  spinner: {
    marginTop: 8,
  },
});

export default AuthGuard;
