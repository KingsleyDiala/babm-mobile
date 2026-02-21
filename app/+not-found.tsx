/**
 * Not Found Handler
 *
 * Handles any unmatched routes/deep links gracefully.
 * This prevents the default "Unmatched Route" error from showing.
 *
 * Common scenarios:
 * - Stripe 3DS redirects with different path formats
 * - Invalid deep links
 * - Old/deprecated deep links
 */

import { useEffect } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { useRouter, useGlobalSearchParams, usePathname } from "expo-router";
import { Home } from "lucide-react-native";
import { useStyles } from "@/styles";
import { logger } from "@/utils/logger";

// Known Stripe redirect path patterns
const STRIPE_REDIRECT_PATTERNS = [
  "stripe-redirect",
  "safepay",
  "stripe",
  "payment-complete",
  "3ds",
];

export default function NotFoundScreen() {
  const router = useRouter();
  const params = useGlobalSearchParams();
  const pathname = usePathname();
  const { colors, spacing } = useStyles();

  useEffect(() => {
    // Check if this looks like a Stripe redirect
    const isStripeRedirectUrl = STRIPE_REDIRECT_PATTERNS.some(
      (pattern) =>
        pathname.toLowerCase().includes(pattern) ||
        Object.keys(params).some((key) => key.toLowerCase().includes("stripe"))
    );

    if (isStripeRedirectUrl) {
      // This is a Stripe redirect that didn't match the explicit routes
      // Navigate back to let the Stripe SDK handle it
      logger.info("Handling Stripe redirect via not-found handler", {
        context: { pathname, params },
      });

      const timer = setTimeout(() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace("/(student)/payments/saved-cards");
        }
      }, 100);

      return () => clearTimeout(timer);
    }

    // Log unmatched routes for debugging
    logger.warn("Unmatched route accessed", {
      context: { pathname, params },
    });

    // Return undefined for non-Stripe redirects (no cleanup needed)
    return undefined;
  }, [pathname, params, router]);

  // Check if this is likely a Stripe redirect
  const isStripeRedirect = STRIPE_REDIRECT_PATTERNS.some(
    (pattern) =>
      pathname.toLowerCase().includes(pattern) ||
      Object.keys(params).some((key) => key.toLowerCase().includes("stripe"))
  );

  // For Stripe redirects, show a simple loading state
  if (isStripeRedirect) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.content}>
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Wird verarbeitet...
          </Text>
        </View>
      </View>
    );
  }

  // For other unmatched routes, show a friendly 404 page
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.errorCode, { color: colors.textSecondary }]}>404</Text>
        <Text style={[styles.title, { color: colors.text }]}>Seite nicht gefunden</Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Die angeforderte Seite existiert nicht.
        </Text>

        <Pressable
          style={[styles.button, { backgroundColor: colors.primary, marginTop: spacing[6] }]}
          onPress={() => router.replace("/")}
        >
          <Home size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>Zur Startseite</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 16,
  },
  errorCode: {
    fontSize: 72,
    fontWeight: "700",
    opacity: 0.3,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    marginTop: 8,
    textAlign: "center",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    gap: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
