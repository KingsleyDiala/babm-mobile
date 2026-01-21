/**
 * Stripe Redirect Handler
 *
 * This route handles the redirect from Stripe's 3D Secure authentication flow.
 * When a user completes 3DS verification in the browser/webview, Stripe redirects
 * back to the app using the configured URL scheme (ba-fahrschule://stripe-redirect).
 *
 * This screen simply shows a loading state briefly, then navigates back.
 * The Stripe SDK handles the authentication result internally.
 */

import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useStyles } from "@/styles";

export default function StripeRedirectScreen() {
  const router = useRouter();
  const { colors } = useStyles();

  useEffect(() => {
    // The Stripe SDK handles the 3DS result internally.
    // We just need to navigate back to let the user continue.
    // Small delay to ensure Stripe SDK processes the redirect.
    const timer = setTimeout(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        // Fallback: navigate to payments if can't go back
        router.replace("/(student)/payments/saved-cards");
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
