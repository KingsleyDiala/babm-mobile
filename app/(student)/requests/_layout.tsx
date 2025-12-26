/**
 * Student Requests Layout
 * Simple stack layout for the requests screens
 */

import { Stack } from "expo-router";

export default function RequestsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    />
  );
}
