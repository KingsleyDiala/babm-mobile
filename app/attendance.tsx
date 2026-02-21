/**
 * Deep Link Handler for Attendance QR Codes
 * Route: babm://attendance?lessonId=xxx&token=yyy
 *
 * When a student scans the instructor's QR code with their system camera,
 * the deep link opens this screen which redirects to the student scanner
 * with the lessonId and token as params (skipping the camera scan step).
 */

import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { logger } from "@/utils/logger";

export default function AttendanceDeepLinkScreen() {
  const { lessonId, token } = useLocalSearchParams<{ lessonId?: string; token?: string }>();

  useEffect(() => {
    if (lessonId && token) {
      // Redirect to student scan-attendance with the parsed params
      // The scan-attendance screen will detect the params and skip to signature pad
      router.replace({
        pathname: "/(student)/scan-attendance",
        params: { lessonId, token },
      } as never);
    } else {
      logger.security("Attendance deep link missing params", { lessonId, token });
      // Navigate back to root if params are missing
      router.replace("/");
    }
  }, [lessonId, token]);

  // Show a brief loading indicator while redirecting
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" />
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
