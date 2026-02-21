/**
 * Vehicles Stack Layout
 * Provides swipe-back navigation for vehicle screens
 */

import { Stack } from "expo-router";
import { useNestedStackOptions } from "@/hooks";

export default function VehiclesLayout() {
  const screenOptions = useNestedStackOptions();

  return (
    <Stack screenOptions={screenOptions}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[id]" />
    </Stack>
  );
}
