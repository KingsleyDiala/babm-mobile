/**
 * Requests & Offers Layout
 * Simple stack wrapper for requests-offers screen
 */

import { Stack } from "expo-router";

export default function RequestsOffersLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
