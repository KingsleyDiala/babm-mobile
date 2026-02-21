/**
 * Stripe SafePay Redirect Handler
 *
 * Alternative redirect endpoint for Stripe 3D Secure authentication.
 * Some Stripe flows redirect to {urlScheme}://safepay instead of stripe-redirect.
 */

import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { useStyles } from "@/styles";

export default function SafePayRedirectScreen() {
  const router = useRouter();
  const { colors } = useStyles();

  useEffect(() => {
    // The Stripe SDK handles the 3DS result internally.
    // Navigate back to let the user continue.
    const timer = setTimeout(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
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
