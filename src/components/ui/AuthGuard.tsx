/**
 * AuthGuard Component
 * Protects screens by redirecting unauthenticated users to login
 * and unauthorized users (wrong role) to their correct dashboard
 */

import { useEffect } from "react";
import { router, useRootNavigationState, useNavigationContainerRef } from "expo-router";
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

  // Get root NavigationContainer ref for reliable navigation from nested screens.
  // router.replace() dispatches StackActions.replace which only targets the focused
  // Stack navigator and does NOT bubble up. From inside (student)/(tabs)/..., the
  // focused Stack is the student Stack — which has no "index" route — so
  // router.replace("/") silently fails. Using the container ref's resetRoot()
  // directly resets the root navigator's state, working from any depth.
  const navigationRef = useNavigationContainerRef();

  // Check if navigation is ready before attempting any navigation
  const rootNavigationState = useRootNavigationState();
  const navigationReady =
    rootNavigationState?.key !== null && rootNavigationState?.key !== undefined;

  useEffect(() => {
    // Wait for navigation to be ready and auth to finish loading
    // CRITICAL: Don't redirect until navigation is ready - prevents "route not found" errors
    if (!navigationReady || isLoading) return undefined;

    // If not authenticated, reset the root navigator to the index screen.
    // The index screen will then redirect to the login screen.
    if (!isAuthenticated) {
      navigationRef.resetRoot({
        index: 0,
        routes: [{ name: "index" }],
      });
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
        } else if (user?.userType === "admin") {
          router.replace("/(admin)/(tabs)" as never);
        } else {
          // Fallback to root if userType is unknown (handles login redirect)
          navigationRef.resetRoot({
            index: 0,
            routes: [{ name: "index" }],
          });
        }
      }, 100);

      return () => clearTimeout(timeout);
    }

    return undefined;
  }, [navigationReady, isLoading, isAuthenticated, user?.userType, requiredRole, navigationRef]);

  // Show loading spinner during initial auth check (before first auth state resolves)
  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Not authenticated (e.g., after logout): keep children mounted but hidden behind
  // a fullscreen overlay. This is critical because unmounting children would also
  // unmount the child Stack navigator, causing router.replace("/") from the logout
  // function to fail silently (the navigation action has no navigator to handle it).
  // The useEffect above handles the redirect to "/".
  if (!isAuthenticated) {
    return (
      <View style={styles.flex}>
        <View style={styles.hiddenChildren} pointerEvents="none">
          {children}
        </View>
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.container,
            { backgroundColor: colors.background },
          ]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  // If navigation isn't ready yet but user is authenticated, return null to prevent flicker
  // The navigation will complete shortly and children will render
  if (!navigationReady) {
    return null;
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
  flex: {
    flex: 1,
  },
  hiddenChildren: {
    flex: 1,
    opacity: 0,
  },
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
